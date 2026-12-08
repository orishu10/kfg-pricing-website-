import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app';
import { pool } from '../db';
import { bearer, createPricingParties, createUser, resetData } from '../test/fixtures';

let token: string;
let customerId: string;
let itemId: string;

beforeEach(async () => {
  await resetData();
  ({ token } = await createUser('admin'));
  ({ customerId, itemId } = await createPricingParties());
});
afterAll(() => pool.end());

const createPricing = async (fields: Record<string, unknown> = {}) => {
  const response = await request(app)
    .post('/api/pricing')
    .set(bearer(token))
    .send({ customer_id: customerId, item_id: itemId, status: 'Draft', ...fields });
  expect(response.status).toBe(201);
  return response.body;
};

const historyOf = async (id: string) =>
  (await request(app).get(`/api/pricing/${id}/history`).set(bearer(token))).body;

describe('POST /api/pricing', () => {
  it('requires a customer and an item', async () => {
    const response = await request(app).post('/api/pricing').set(bearer(token)).send({ customer_id: customerId });
    expect(response.status).toBe(400);
  });

  it('rejects an unknown customer with a 400, not a 500', async () => {
    const response = await request(app)
      .post('/api/pricing')
      .set(bearer(token))
      .send({ customer_id: 'NOPE', item_id: itemId });
    expect(response.status).toBe(400);
  });

  it('stores empty numeric fields as null', async () => {
    const created = await createPricing({ ex_rate: '', price_unit: '' });
    expect(created.ex_rate).toBeNull();
    expect(created.price_unit).toBeNull();
  });

  it('returns the joined customer, item and supplier names', async () => {
    const created = await createPricing();
    const response = await request(app).get(`/api/pricing/${created.id}`).set(bearer(token));
    expect(response.body).toMatchObject({
      customer_name: 'Test Customer',
      description: 'Test Item',
      supplier_name: 'Test Supplier',
    });
  });
});

describe('PUT /api/pricing/:id', () => {
  it('records only the changed columns in history', async () => {
    const created = await createPricing({ price_unit: 10, brand: 'Acme' });
    const response = await request(app)
      .put(`/api/pricing/${created.id}`)
      .set(bearer(token))
      .send({ ...created, price_unit: 12.5, updated_by: 'dana' });
    expect(response.status).toBe(200);

    const history = await historyOf(created.id);
    expect(history).toHaveLength(1);
    expect(history[0].changed_by).toBe('dana');
    expect(Object.keys(history[0].changes)).toEqual(['price_unit']);
    expect(Number(history[0].changes.price_unit.from)).toBe(10);
    expect(Number(history[0].changes.price_unit.to)).toBe(12.5);
  });

  it('writes no history when nothing changed', async () => {
    const created = await createPricing({ price_unit: 10 });
    await request(app).put(`/api/pricing/${created.id}`).set(bearer(token)).send(created);
    expect(await historyOf(created.id)).toEqual([]);
  });

  it('returns 404 for a missing pricing', async () => {
    const response = await request(app)
      .put('/api/pricing/999')
      .set(bearer(token))
      .send({ customer_id: customerId, item_id: itemId });
    expect(response.status).toBe(404);
  });
});

describe('PATCH /api/pricing/archive', () => {
  it('archives the rows and logs a status change for each', async () => {
    const first = await createPricing();
    const second = await createPricing({ status: 'Active' });
    const response = await request(app)
      .patch('/api/pricing/archive')
      .set(bearer(token))
      .send({ ids: [first.id, second.id, 'missing'], updated_by: 'dana' });

    expect(response.body).toEqual({ archived: 2, notFound: 1 });
    const history = await historyOf(second.id);
    expect(history[0].changes).toEqual({ status: { from: 'Active', to: 'Archive' } });
  });

  it('does not re-archive or re-log rows already archived', async () => {
    const created = await createPricing();
    await request(app).patch('/api/pricing/archive').set(bearer(token)).send({ ids: [created.id] });
    const again = await request(app).patch('/api/pricing/archive').set(bearer(token)).send({ ids: [created.id] });
    expect(again.body.archived).toBe(0);
    expect(await historyOf(created.id)).toHaveLength(1);
  });

  it('rejects a missing or malformed id list', async () => {
    const empty = await request(app).patch('/api/pricing/archive').set(bearer(token)).send({ ids: [] });
    const numeric = await request(app).patch('/api/pricing/archive').set(bearer(token)).send({ ids: [1] });
    expect(empty.status).toBe(400);
    expect(numeric.status).toBe(400);
  });

  it('has no delete route — pricing is never deleted', async () => {
    const created = await createPricing();
    await request(app).delete(`/api/pricing/${created.id}`).set(bearer(token));
    const response = await request(app).get(`/api/pricing/${created.id}`).set(bearer(token));
    expect(response.status).toBe(200);
  });
});
