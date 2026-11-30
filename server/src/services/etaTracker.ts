import { pool } from '../db';
import { isMailConfigured, sendMail } from './mailer';
import { configuredCarriers } from './containerTracking/carriers';
import { trackShipment, type TrackableShipment, type TrackingResult } from './containerTracking';
import { etaEmailHtml, etaEmailSubject, etaEmailText, type EtaChange, type EtaRunSummary } from './etaChangeEmail';

interface TrackedShipmentRow extends TrackableShipment {
  id: string;
  customer: string | null;
  pod: string | null;
  eta: string | null;
  new_eta_plan: string | null;
}

export interface ShipmentCheckOutcome {
  result: TrackingResult;
  change: EtaChange | null;
}

const TICK_MS = 15 * 60 * 1000;

const DEFAULT_TRACKING_HOUR = 7;

const DEFAULT_TRACKING_TIMEZONE = 'Asia/Jerusalem';

const DEFAULT_TRACKING_RECIPIENTS = ['log.il@kfg.co.il'];

const LOOKBACK_DAYS = 7;

const CLOSED_STATUSES = ['Arrived', 'Delivered', 'Closed'];

const SHIPMENT_SELECT = `SELECT id, customer, pod, shipping_line, container_number, mbl_number, booking,
         to_char(eta, 'YYYY-MM-DD') AS eta,
         to_char(new_eta_plan, 'YYYY-MM-DD') AS new_eta_plan
    FROM weekly_shipments`;

const trackingHour = (): number => {
  const parsed = Number(process.env.ETA_TRACKING_HOUR);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 23 ? parsed : DEFAULT_TRACKING_HOUR;
};

const trackingTimezone = (): string => process.env.ETA_TRACKING_TIMEZONE?.trim() || DEFAULT_TRACKING_TIMEZONE;

const zonedParts = (): { date: string; hour: number } => {
  const now = new Date();
  try {
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: trackingTimezone() }).format(now);
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', { hourCycle: 'h23', hour: '2-digit', timeZone: trackingTimezone() }).format(now),
    );
    return { date, hour };
  } catch {
    console.warn(`⚠ Unknown ETA_TRACKING_TIMEZONE "${trackingTimezone()}" — falling back to server time`);
    return { date: now.toISOString().slice(0, 10), hour: now.getHours() };
  }
};

const recipients = (): string[] => {
  const configured = (process.env.ETA_TRACKING_RECIPIENTS ?? '')
    .split(',')
    .map((address) => address.trim())
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_TRACKING_RECIPIENTS;
};

const loadActiveShipments = async (): Promise<TrackedShipmentRow[]> => {
  const result = await pool.query<TrackedShipmentRow>(
    `${SHIPMENT_SELECT}
      WHERE shipping_line IS NOT NULL AND shipping_line <> ''
        AND COALESCE(NULLIF(container_number, ''), NULLIF(mbl_number, ''), NULLIF(booking, '')) IS NOT NULL
        AND (status IS NULL OR status <> ALL($1::text[]))
        AND (COALESCE(new_eta_plan, eta) IS NULL OR COALESCE(new_eta_plan, eta) >= CURRENT_DATE - $2::int)
      ORDER BY id ASC`,
    [CLOSED_STATUSES, LOOKBACK_DAYS],
  );
  return result.rows;
};

const loadShipment = async (id: string): Promise<TrackedShipmentRow | null> => {
  const result = await pool.query<TrackedShipmentRow>(`${SHIPMENT_SELECT} WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
};

const saveOutcome = async (shipment: TrackedShipmentRow, result: TrackingResult): Promise<EtaChange | null> => {
  const currentPlan = shipment.new_eta_plan ?? shipment.eta;
  const changed = result.status === 'ok' && result.eta !== null && result.eta !== currentPlan;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE weekly_shipments
          SET eta_checked_at = NOW(),
              eta_check_status = $2,
              eta_check_message = $3,
              new_eta_plan = CASE WHEN $4::date IS NULL THEN new_eta_plan ELSE $4::date END
        WHERE id = $1`,
      [shipment.id, result.status, result.message.slice(0, 500), result.status === 'ok' ? result.eta : null],
    );
    if (changed) {
      await client.query(
        `INSERT INTO shipment_eta_changes (shipment_id, previous_eta, new_eta, source)
         VALUES ($1, $2, $3, $4)`,
        [shipment.id, currentPlan, result.eta, result.carrier],
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  if (!changed || !result.eta) return null;
  return {
    id: shipment.id,
    customer: shipment.customer,
    container_number: shipment.container_number,
    shipping_line: shipment.shipping_line,
    pod: shipment.pod,
    eta: shipment.eta,
    previous_eta: currentPlan,
    new_eta: result.eta,
  };
};

const checkLoadedShipment = async (shipment: TrackedShipmentRow): Promise<ShipmentCheckOutcome> => {
  const result = await trackShipment(shipment);
  const change = await saveOutcome(shipment, result);
  return { result, change };
};

export const checkShipmentEta = async (id: string): Promise<ShipmentCheckOutcome | null> => {
  const shipment = await loadShipment(id);
  return shipment ? checkLoadedShipment(shipment) : null;
};

const claimTodaysRun = async (date: string): Promise<boolean> => {
  const result = await pool.query(
    `INSERT INTO eta_tracking_runs (run_date) VALUES ($1) ON CONFLICT DO NOTHING RETURNING run_date`,
    [date],
  );
  return (result.rowCount ?? 0) > 0;
};

const finishRun = async (date: string, summary: EtaRunSummary): Promise<void> => {
  await pool.query(
    `UPDATE eta_tracking_runs SET finished_at = NOW(), checked = $2, changed = $3, failed = $4 WHERE run_date = $1`,
    [date, summary.checked, summary.changes.length, summary.failed],
  );
};

const notify = async (summary: EtaRunSummary): Promise<void> => {
  if (summary.changes.length === 0 && summary.rejectedCarriers.length === 0) return;
  if (!isMailConfigured()) return;
  await sendMail({
    to: recipients(),
    subject: etaEmailSubject(summary),
    html: etaEmailHtml(summary),
    text: etaEmailText(summary),
  });
};

export const runEtaTracking = async (date: string): Promise<EtaRunSummary> => {
  const shipments = await loadActiveShipments();
  const summary: EtaRunSummary = { changes: [], rejectedCarriers: [], checked: 0, failed: 0 };

  for (const shipment of shipments) {
    const { result, change } = await checkLoadedShipment(shipment);
    if (result.status === 'unsupported') continue;
    summary.checked += 1;
    if (result.status === 'error') summary.failed += 1;
    if (result.authFailed && !summary.rejectedCarriers.includes(result.carrier)) {
      summary.rejectedCarriers.push(result.carrier);
    }
    if (change) summary.changes.push(change);
  }

  await finishRun(date, summary);
  await notify(summary);
  return summary;
};

export const startEtaTracker = (): void => {
  const carriers = configuredCarriers();
  if (carriers.length === 0) {
    console.warn('⚠ ETA tracking disabled — no carrier API credentials are set');
    return;
  }

  const tick = async () => {
    const { date, hour } = zonedParts();
    if (hour < trackingHour()) return;
    if (!(await claimTodaysRun(date))) return;
    const summary = await runEtaTracking(date);
    console.log(
      `✓ ETA tracking: ${summary.checked} checked, ${summary.changes.length} changed, ${summary.failed} failed`,
    );
  };

  const safeTick = () => tick().catch((err) => console.error('✗ ETA tracking failed:', err));

  safeTick();
  setInterval(safeTick, TICK_MS);
  console.log(
    `✓ ETA tracking scheduled daily from ${String(trackingHour()).padStart(2, '0')}:00 ${trackingTimezone()} for ${carriers
      .map((carrier) => carrier.name)
      .join(', ')}`,
  );
};
