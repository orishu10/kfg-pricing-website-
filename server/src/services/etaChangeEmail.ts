export interface EtaChange {
  id: string;
  customer: string | null;
  container_number: string | null;
  shipping_line: string | null;
  pod: string | null;
  eta: string | null;
  previous_eta: string | null;
  new_eta: string;
}

export interface EtaRunSummary {
  changes: EtaChange[];
  rejectedCarriers: string[];
  checked: number;
  failed: number;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const appBaseUrl = (): string => process.env.APP_URL?.trim().replace(/\/+$/, '') ?? '';

const shipmentsUrl = (): string => {
  const base = appBaseUrl();
  return base ? `${base}/logistics/weekly-shipments` : '';
};

const shiftInDays = (from: string | null, to: string): number | null => {
  if (!from) return null;
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  return Number.isNaN(days) ? null : days;
};

const shiftLabel = (change: EtaChange): string => {
  const days = shiftInDays(change.previous_eta, change.new_eta);
  if (days === null || days === 0) return '';
  return days > 0 ? `+${days} day${days === 1 ? '' : 's'}` : `${days} day${days === -1 ? '' : 's'}`;
};

const cell = (content: string, extra = ''): string =>
  `<td style="padding:8px 10px;border-bottom:1px solid #e0e0e0;font-size:13px;color:#222;${extra}">${content}</td>`;

const headerCell = (label: string): string =>
  `<th align="left" style="padding:8px 10px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#666;border-bottom:2px solid #c41230;">${label}</th>`;

const text = (value: string | null): string => escapeHtml(value?.trim() || '—');

export const etaEmailSubject = (summary: EtaRunSummary): string =>
  summary.changes.length > 0
    ? `ETA Update - ${summary.changes.length} container${summary.changes.length === 1 ? '' : 's'} changed`
    : 'ETA Tracking - carrier API key rejected';

export const etaEmailHtml = (summary: EtaRunSummary): string => {
  const rows = summary.changes
    .map((change) =>
      `<tr>${cell(`<strong>LOG ${escapeHtml(change.id)}</strong>`)}${cell(text(change.customer))}${cell(
        `${text(change.container_number)}<div style="color:#666;font-size:12px;">${text(change.shipping_line)}</div>`,
      )}${cell(text(change.pod))}${cell(text(change.eta), 'white-space:nowrap;')}${cell(
        `<strong style="color:#c41230;">${escapeHtml(change.new_eta)}</strong> <span style="color:#666;font-size:12px;">${shiftLabel(change)}</span>`,
        'white-space:nowrap;',
      )}</tr>`,
    )
    .join('');

  const table = summary.changes.length
    ? `<table cellspacing="0" cellpadding="0" style="width:100%;max-width:820px;border-collapse:collapse;">
    <thead><tr>${headerCell('Shipment')}${headerCell('Customer')}${headerCell('Container')}${headerCell('POD')}${headerCell('ETA')}${headerCell('New ETA Plan')}</tr></thead>
    <tbody>${rows}</tbody>
  </table>`
    : '';

  const rejected = summary.rejectedCarriers.length
    ? `<p style="margin-top:16px;font-size:13px;color:#c41230;"><strong>API key rejected:</strong> ${summary.rejectedCarriers
        .map(escapeHtml)
        .join(', ')} — the key may have expired. Please renew it on the carrier's portal.</p>`
    : '';

  const url = shipmentsUrl();
  return `<div style="font-family:Arial,Helvetica,sans-serif;background:#ffffff;padding:24px;">
  ${table}
  ${rejected}
  <p style="margin-top:14px;font-size:12px;color:#666;">Checked ${summary.checked} shipment(s), ${summary.failed} could not be checked.</p>
  ${url ? `<div style="margin-top:8px;"><a href="${escapeHtml(url)}" style="color:#c41230;font-weight:bold;font-size:13px;text-decoration:none;">Open Weekly Shipments</a></div>` : ''}
</div>`;
};

export const etaEmailText = (summary: EtaRunSummary): string =>
  [
    ...summary.changes.map((change) =>
      [
        `LOG ${change.id}`,
        change.customer,
        change.container_number,
        change.shipping_line,
        `ETA ${change.eta ?? '—'} → New ETA Plan ${change.new_eta} ${shiftLabel(change)}`.trim(),
      ]
        .filter(Boolean)
        .join(' | '),
    ),
    summary.rejectedCarriers.length
      ? `API key rejected: ${summary.rejectedCarriers.join(', ')} — please renew it on the carrier's portal.`
      : '',
    `Checked ${summary.checked} shipment(s), ${summary.failed} could not be checked.`,
    shipmentsUrl(),
  ]
    .filter(Boolean)
    .join('\n');
