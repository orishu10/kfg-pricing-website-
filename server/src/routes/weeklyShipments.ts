import express, { Router, Request, Response } from 'express';
import { pool } from '../db';
import {
  MAX_FILE_BYTES, contentDisposition, fileTooLargeHandler, safeFilename, uploadMimeType, uploadProblem,
} from '../services/fileUpload';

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
  'customer_payment_terms', 'export_customs_release', 'kfg_po_number', 'storage', 'pickup_date',
  'freight_payment', 'container_value', 'container_value_currency', 'bl_fee', 'bl_fee_currency',
  'warehouse_currency', 'trucking_currency', 'extras_currency',
] as const;

const SINGLE_FILE_DOCUMENTS = [
  'inv_file', 'inv_customs_file', 'pl_file', 'draft_bl_file', 'final_bl_file', 'export_entry_file',
  'do_file', 'health_certificate_file', 'euro1_file', 'coo_file',
];

const MULTIPLE_FILE_DOCUMENTS = ['tfc_inv_files', 'mh_inv_files'];

const isDocumentType = (value: unknown): value is string =>
  typeof value === 'string' && [...SINGLE_FILE_DOCUMENTS, ...MULTIPLE_FILE_DOCUMENTS].includes(value);

const FILE_METADATA = 'id, shipment_id, document_type, filename AS file_name, size_bytes AS file_size, uploaded_by, created_at';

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

router.get('/:id/files', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT ${FILE_METADATA} FROM shipment_files WHERE shipment_id = $1 ORDER BY created_at ASC, id ASC`,
      [req.params.id],
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch shipment files' });
  }
});

router.get('/:id/files/:fileId', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT filename, mime_type, content FROM shipment_files WHERE id = $1 AND shipment_id = $2',
      [req.params.fileId, req.params.id],
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'File not found' });
    const { filename, mime_type, content } = result.rows[0];
    res.setHeader('Content-Type', mime_type);
    res.setHeader('Content-Disposition', contentDisposition(filename));
    res.send(content);
  } catch (err) {
    res.status(500).json({ error: 'Failed to download the file' });
  }
});

router.post(
  '/:id/files',
  express.raw({ type: '*/*', limit: MAX_FILE_BYTES }),
  async (req: Request, res: Response) => {
    const documentType = req.query.document;
    if (!isDocumentType(documentType)) return res.status(400).json({ error: 'Unknown document type' });
    const filename = safeFilename(req.query.name);
    const content = req.body;
    const problem = uploadProblem(filename, content);
    if (problem) return res.status(400).json({ error: problem });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      if (SINGLE_FILE_DOCUMENTS.includes(documentType)) {
        await client.query(
          'DELETE FROM shipment_files WHERE shipment_id = $1 AND document_type = $2',
          [req.params.id, documentType],
        );
      }
      const result = await client.query(
        `INSERT INTO shipment_files (shipment_id, document_type, filename, mime_type, size_bytes, content, uploaded_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING ${FILE_METADATA}`,
        [req.params.id, documentType, filename, uploadMimeType(req.query.type), content.length, content,
          n(req.user?.username)],
      );
      await client.query('COMMIT');
      res.status(201).json(result.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      if ((err as { code?: string }).code === '23503') {
        return res.status(404).json({ error: 'Shipment not found' });
      }
      res.status(500).json({ error: 'Failed to upload the file' });
    } finally {
      client.release();
    }
  },
);

router.delete('/:id/files/:fileId', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'DELETE FROM shipment_files WHERE id = $1 AND shipment_id = $2 RETURNING id',
      [req.params.fileId, req.params.id],
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'File not found' });
    res.json({ message: 'File deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete the file' });
  }
});

router.use(fileTooLargeHandler);

export default router;
