import { Router, Request, Response } from 'express';
import { pool } from '../db';

const router = Router();

const UNIQUE_VIOLATION = '23505';
const DUPLICATE_LOGGER_ERROR = 'A logger with that ID already exists';

const n = (v: unknown) => (v === '' || v === undefined ? null : v);

const COLUMNS = ['logger_id', 'expiration_date', 'issued_to'] as const;

const isUniqueViolation = (err: unknown) => (err as { code?: string }).code === UNIQUE_VIOLATION;

const loggerValues = (body: Record<string, unknown>) =>
  COLUMNS.map((column) => (column === 'logger_id' ? String(body.logger_id ?? '').trim() : n(body[column])));

router.get('/', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM temp_loggers ORDER BY expiration_date ASC NULLS LAST, logger_id ASC',
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch temp loggers' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM temp_loggers WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Temp logger not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch temp logger' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const values = loggerValues(req.body);
  if (!values[0]) return res.status(400).json({ error: 'Logger ID is required' });
  try {
    const result = await pool.query(
      `INSERT INTO temp_loggers (${COLUMNS.join(', ')}, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $4) RETURNING *`,
      [...values, n(req.body.updated_by)],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (isUniqueViolation(err)) return res.status(409).json({ error: DUPLICATE_LOGGER_ERROR });
    res.status(500).json({ error: 'Failed to create temp logger' });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  const values = loggerValues(req.body);
  if (!values[0]) return res.status(400).json({ error: 'Logger ID is required' });
  const set = [...COLUMNS, 'updated_by'].map((column, index) => `${column} = $${index + 1}`).join(', ');
  try {
    const result = await pool.query(
      `UPDATE temp_loggers SET ${set} WHERE id = $${COLUMNS.length + 2} RETURNING *`,
      [...values, n(req.body.updated_by), req.params.id],
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Temp logger not found' });
    res.json(result.rows[0]);
  } catch (err) {
    if (isUniqueViolation(err)) return res.status(409).json({ error: DUPLICATE_LOGGER_ERROR });
    res.status(500).json({ error: 'Failed to update temp logger' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('DELETE FROM temp_loggers WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Temp logger not found' });
    res.json({ message: 'Temp logger deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete temp logger' });
  }
});

export default router;
