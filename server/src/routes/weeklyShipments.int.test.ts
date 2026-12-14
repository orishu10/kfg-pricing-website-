import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app';
import { pool } from '../db';
import { bearer, createUser, resetData } from '../test/fixtures';

beforeEach(resetData);
afterAll(() => pool.end());

const logisticsToken = async () => (await createUser('user', ['logistics'])).token;

const createShipment = async (token: string, body: Record<string, unknown> = {}) =>
  request(app).post('/api/weekly-shipments').set(bearer(token)).send({ customer: 'Test Customer', ...body });

const upload = (token: string, shipmentId: string, document: string, name: string, content = 'file-bytes') =>
  request(app)
    .post(`/api/weekly-shipments/${shipmentId}/files`)
    .query({ document, name, type: 'application/pdf' })
    .set(bearer(token))
    .set('Content-Type', 'application/octet-stream')
    .send(Buffer.from(content));

describe('weekly shipment details and costs', () => {
  it('stores the new shipping detail and cost fields', async () => {
    const token = await logisticsToken();
    const created = await createShipment(token, {
      customer_payment_terms: 'Net 30',
      export_customs_release: true,
      kfg_po_number: 'PO-77',
      storage: true,
      pickup_date: '2026-12-20',
      freight_payment: 'Collect',
      container_value: '25000',
      container_value_currency: 'EUR',
      bl_fee: '',
      warehouse_currency: 'USD',
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      customer_payment_terms: 'Net 30',
      export_customs_release: true,
      kfg_po_number: 'PO-77',
      storage: true,
      freight_payment: 'Collect',
      container_value: '25000.0000',
      container_value_currency: 'EUR',
      bl_fee: null,
      warehouse_currency: 'USD',
    });
  });
});

describe('weekly shipment documents', () => {
  it('replaces a single-file document on re-upload', async () => {
    const token = await logisticsToken();
    const { body: shipment } = await createShipment(token);
    await upload(token, shipment.id, 'inv_file', 'first.pdf');
    const second = await upload(token, shipment.id, 'inv_file', 'second.pdf', 'second-bytes');
    expect(second.status).toBe(201);

    const list = await request(app).get(`/api/weekly-shipments/${shipment.id}/files`).set(bearer(token));
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({ document_type: 'inv_file', file_name: 'second.pdf' });
    expect(list.body[0].content).toBeUndefined();

    const download = await request(app)
      .get(`/api/weekly-shipments/${shipment.id}/files/${list.body[0].id}`)
      .set(bearer(token))
      .buffer(true)
      .parse((response, callback) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      });
    expect(download.status).toBe(200);
    expect((download.body as Buffer).toString()).toBe('second-bytes');
  });

  it('keeps every file of a multiple-file document', async () => {
    const token = await logisticsToken();
    const { body: shipment } = await createShipment(token);
    await upload(token, shipment.id, 'tfc_inv_files', 'tfc-1.pdf');
    await upload(token, shipment.id, 'tfc_inv_files', 'tfc-2.pdf');

    const list = await request(app).get(`/api/weekly-shipments/${shipment.id}/files`).set(bearer(token));
    expect(list.body.map((file: { file_name: string }) => file.file_name)).toEqual(['tfc-1.pdf', 'tfc-2.pdf']);

    const removed = await request(app)
      .delete(`/api/weekly-shipments/${shipment.id}/files/${list.body[0].id}`)
      .set(bearer(token));
    expect(removed.status).toBe(200);
    const after = await request(app).get(`/api/weekly-shipments/${shipment.id}/files`).set(bearer(token));
    expect(after.body).toHaveLength(1);
  });

  it('rejects unknown document types and disallowed file types', async () => {
    const token = await logisticsToken();
    const { body: shipment } = await createShipment(token);
    expect((await upload(token, shipment.id, 'passport', 'a.pdf')).status).toBe(400);
    expect((await upload(token, shipment.id, 'inv_file', 'script.exe')).status).toBe(400);
  });

  it('returns 404 when the shipment does not exist', async () => {
    const token = await logisticsToken();
    expect((await upload(token, '999', 'inv_file', 'a.pdf')).status).toBe(404);
  });

  it('removes the files with their shipment', async () => {
    const token = await logisticsToken();
    const { body: shipment } = await createShipment(token);
    await upload(token, shipment.id, 'coo_file', 'coo.pdf');
    await request(app).delete(`/api/weekly-shipments/${shipment.id}`).set(bearer(token));
    const remaining = await pool.query('SELECT 1 FROM shipment_files WHERE shipment_id = $1', [shipment.id]);
    expect(remaining.rowCount).toBe(0);
  });
});

describe('shipment lookup lists', () => {
  it('serves the HS code, loading location and trucking company lists', async () => {
    const token = await logisticsToken();
    const lookups = await request(app).get('/api/lookups').set(bearer(token));
    expect(lookups.status).toBe(200);
    expect(lookups.body).toHaveProperty('hs_code');
    expect(lookups.body).toHaveProperty('loading_location');
    expect(lookups.body).toHaveProperty('trucking_company');
  });
});
