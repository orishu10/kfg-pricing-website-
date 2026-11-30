import { Router, Request, Response } from 'express';
import { pool } from '../db';
import { checkShipmentEta } from '../services/etaTracker';
import { configuredCarriers } from '../services/containerTracking/carriers';

const router = Router();

const n = (v: unknown) => (v === '' || v === undefined ? null : v);

const JSON_COLUMNS = ['suppliers', 'purchase_orders', 'invoices', 'packing_lists'] as const;

const COLUMNS = [
  'con', 'customer', 'supplier', 'description', 'pup', 'pol', 'pod',
  'vessel', 'voyage', 'etd', 'eta', 'booked',
  'route', 'status', 'format_id',
  'customer_incoterms', 'supplier_incoterms', 'suppliers',
  'loading_place', 'loading_date', 'trucking_company',
  'container_number', 'shipping_line', 'seal_number', 'mbl_number',
  'temp_logger', 'booking', 'temperature', 'tfc_reference', 'export_release', 'schedule_id',
  'purchase_orders', 'invoices', 'packing_lists',
  'isf', 'bl', 'export_entry', 'trucking_invoice', 'sea_freight_invoice',
  'fob_charge', 'cif_charge', 'bl_manifest', 'bl_credit', 'additional_ees',
  'reserve', 'drop_container', 'warehouse_208', 'trucking_charge', 'extras',
] as const;

const isJsonColumn = (column: string) => JSON_COLUMNS.includes(column as (typeof JSON_COLUMNS)[number]);

const columnValue = (body: Record<string, unknown>, column: string) =>
  isJsonColumn(column) ? JSON.stringify(Array.isArray(body[column]) ? body[column] : []) : n(body[column]);

router.get('/', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM weekly_shipments ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch shipments' });
  }
});

router.get('/eta-tracking/carriers', (_req: Request, res: Response) => {
  res.json(configuredCarriers().map((carrier) => ({ code: carrier.code, name: carrier.name, shippingLines: carrier.shippingLines })));
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM weekly_shipments WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Shipment not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch shipment' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const cols = [...COLUMNS, 'created_by', 'updated_by'];
  const values = [
    ...COLUMNS.map((c) => columnValue(req.body, c)),
    n(req.body.created_by),
    n(req.body.updated_by),
  ];
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
  try {
    const result = await pool.query(
      `INSERT INTO weekly_shipments (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
      values,
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create shipment' });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  const cols = [...COLUMNS, 'updated_by'];
  const set = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const values = [
    ...COLUMNS.map((c) => columnValue(req.body, c)),
    n(req.body.updated_by),
    req.params.id,
  ];
  try {
    const result = await pool.query(
      `UPDATE weekly_shipments SET ${set} WHERE id = $${cols.length + 1} RETURNING *`,
      values,
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Shipment not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update shipment' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('DELETE FROM weekly_shipments WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Shipment not found' });
    res.json({ message: 'Shipment deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete shipment' });
  }
});

router.get('/:id/eta-changes', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT id, shipment_id, to_char(previous_eta, 'YYYY-MM-DD') AS previous_eta,
              to_char(new_eta, 'YYYY-MM-DD') AS new_eta, source, detected_at
         FROM shipment_eta_changes
        WHERE shipment_id = $1
        ORDER BY detected_at DESC, id DESC`,
      [req.params.id],
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch ETA changes' });
  }
});

router.post('/:id/track-eta', async (req: Request, res: Response) => {
  try {
    const outcome = await checkShipmentEta(req.params.id);
    if (!outcome) return res.status(404).json({ error: 'Shipment not found' });
    const shipment = await pool.query('SELECT * FROM weekly_shipments WHERE id = $1', [req.params.id]);
    res.json({ result: outcome.result, changed: outcome.change !== null, shipment: shipment.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to check ETA' });
  }
});

export default router;
