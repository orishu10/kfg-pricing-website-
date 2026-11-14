import { Router, Request, Response } from 'express';
import { pool } from '../db';

const router = Router();

const n = (v: unknown) => (v === '' || v === undefined ? null : v);

const ARCHIVE_STATUS = 'Archive';

const COLUMNS = [
  'customer_id', 'item_id', 'kfg_sku', 'brand', 'status',
  'currency', 'pack_size', 'currency_pair', 'ex_rate',
  'unit_weight', 'units_in_case', 'cases_in_fcl',
  'cases_per_pallet', 'pallets_per_fcl', 'pallets', 'route', 'container_type', 'incoterms_supplier', 'incoterms_customer',
  'fob', 'cif', 'dap', 'ddp',
  'supplier_price_unit', 'supplier_price_case', 'supplier_price_fcl', 'supplier_price_1kg',
  'price_unit_ils', 'price_unit_usd', 'price_case_ils', 'price_case_usd', 'price_fcl_usd',
  'sub_total_1', 'sub_total_2', 'us_tariff', 'us_tariff_pct', 'import_factor',
  'kfg_commission', 'kfg_commission_pct', 'kfg_commission_total', 'total', 'usd_nis',
  'supervision_cost', 'supervision_fees', 'supervision_cost_rate', 'supervision_fees_rate',
  'cost_unit', 'cost_case', 'cost_1kg', 'price_unit', 'price_case', 'price_1kg',
  'sap_price_unit', 'sap_price_case', 'sap_price_1kg', 'weight_unit',
] as const;

const LIST_SELECT = `
  SELECT p.*,
         c.name AS customer_name,
         c.short_name AS customer_short_name,
         c.us_tariff_applies,
         i.name AS description,
         i.size AS size,
         s.name AS supplier_name,
         s.short_name AS supplier_short_name,
         s.requires_supervision
  FROM pricing p
  JOIN customers c ON c.id = p.customer_id
  JOIN items     i ON i.id = p.item_id
  JOIN suppliers s ON s.id = i.supplier_id
`;

router.get('/', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(`${LIST_SELECT} ORDER BY p.id ASC`);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pricing' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`${LIST_SELECT} WHERE p.id = $1`, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Pricing not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pricing' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const { customer_id, item_id } = req.body;
  if (!customer_id || !item_id) {
    return res.status(400).json({ error: 'customer_id and item_id are required' });
  }
  const cols = [...COLUMNS, 'created_by', 'updated_by'];
  const values = [
    ...COLUMNS.map((c) => n(req.body[c])),
    n(req.body.created_by),
    n(req.body.updated_by),
  ];
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
  try {
    const result = await pool.query(
      `INSERT INTO pricing (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
      values,
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    console.error('POST /api/pricing failed:', err);
    if (err.code === '23503') return res.status(400).json({ error: 'Invalid customer_id or item_id' });
    res.status(500).json({ error: 'Failed to create pricing' });
  }
});

router.get('/:id/history', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, changed_by, changed_at, changes FROM pricing_history WHERE pricing_id = $1 ORDER BY changed_at DESC, id DESC',
      [req.params.id],
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pricing history' });
  }
});

const changedColumns = (before: Record<string, unknown>, after: Record<string, unknown>) =>
  Object.fromEntries(
    COLUMNS.filter((c) => String(before[c] ?? '') !== String(after[c] ?? '')).map((c) => [
      c,
      { from: before[c] ?? null, to: after[c] ?? null },
    ]),
  );

router.put('/:id', async (req: Request, res: Response) => {
  const cols = [...COLUMNS, 'updated_by'];
  const set = cols.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const values = [
    ...COLUMNS.map((c) => n(req.body[c])),
    n(req.body.updated_by),
    req.params.id,
  ];
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const before = await client.query('SELECT * FROM pricing WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (before.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Pricing not found' });
    }
    const result = await client.query(
      `UPDATE pricing SET ${set} WHERE id = $${cols.length + 1} RETURNING *`,
      values,
    );
    const changes = changedColumns(before.rows[0], result.rows[0]);
    if (Object.keys(changes).length > 0) {
      await client.query(
        'INSERT INTO pricing_history (pricing_id, changed_by, changes) VALUES ($1, $2, $3)',
        [req.params.id, n(req.body.updated_by), JSON.stringify(changes)],
      );
    }
    await client.query('COMMIT');
    res.json(result.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('PUT /api/pricing failed:', err);
    res.status(500).json({ error: 'Failed to update pricing' });
  } finally {
    client.release();
  }
});

router.patch('/archive', async (req: Request, res: Response) => {
  const ids: unknown = req.body.ids;
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id) => typeof id === 'string')) {
    return res.status(400).json({ error: 'ids must be a non-empty list' });
  }
  const changedBy = n(req.body.updated_by);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const before = await client.query(
      'SELECT id, status FROM pricing WHERE id = ANY($1) FOR UPDATE',
      [ids],
    );
    const toArchive = before.rows.filter((row) => row.status !== ARCHIVE_STATUS);
    if (toArchive.length > 0) {
      await client.query(
        'UPDATE pricing SET status = $1, updated_by = $2 WHERE id = ANY($3)',
        [ARCHIVE_STATUS, changedBy, toArchive.map((row) => row.id)],
      );
      for (const row of toArchive) {
        await client.query(
          'INSERT INTO pricing_history (pricing_id, changed_by, changes) VALUES ($1, $2, $3)',
          [row.id, changedBy, JSON.stringify({ status: { from: row.status ?? null, to: ARCHIVE_STATUS } })],
        );
      }
    }
    await client.query('COMMIT');
    res.json({ archived: toArchive.length, notFound: ids.length - before.rows.length });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('PATCH /api/pricing/archive failed:', err);
    res.status(500).json({ error: 'Failed to archive pricing' });
  } finally {
    client.release();
  }
});

export default router;
