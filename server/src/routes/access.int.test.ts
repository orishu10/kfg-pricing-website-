import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app';
import { pool } from '../db';
import { bearer, createPricingParties, createUser, resetData } from '../test/fixtures';

beforeEach(resetData);
afterAll(() => pool.end());

describe('API access control', () => {
  it('serves the health check without a token', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
  });

  it('requires a token for protected routes', async () => {
    const response = await request(app).get('/api/pricing');
    expect(response.status).toBe(401);
  });

  it('keeps customer accounts out of internal data', async () => {
    const { token } = await createUser('customer', ['pricing']);
    const response = await request(app).get('/api/pricing').set(bearer(token));
    expect(response.status).toBe(403);
  });

  it('lets a user read a module they cannot change, but not write to it', async () => {
    const { token } = await createUser('user', ['dbm']);
    const { customerId, itemId } = await createPricingParties();
    const read = await request(app).get('/api/pricing').set(bearer(token));
    const write = await request(app)
      .post('/api/pricing')
      .set(bearer(token))
      .send({ customer_id: customerId, item_id: itemId });
    expect(read.status).toBe(200);
    expect(write.status).toBe(403);
  });

  it('lets a user with the module permission write to it', async () => {
    const { token } = await createUser('user', ['pricing']);
    const { customerId, itemId } = await createPricingParties();
    const response = await request(app)
      .post('/api/pricing')
      .set(bearer(token))
      .send({ customer_id: customerId, item_id: itemId });
    expect(response.status).toBe(201);
  });

  it('restricts user management to admins', async () => {
    const manager = await createUser('manager');
    const admin = await createUser('admin');
    expect((await request(app).get('/api/users').set(bearer(manager.token))).status).toBe(403);
    expect((await request(app).get('/api/users').set(bearer(admin.token))).status).toBe(200);
  });
});
