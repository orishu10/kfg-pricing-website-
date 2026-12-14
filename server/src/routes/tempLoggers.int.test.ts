import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app';
import { pool } from '../db';
import { bearer, createUser, resetData } from '../test/fixtures';

beforeEach(resetData);
afterAll(() => pool.end());

const logisticsToken = async () => (await createUser('user', ['logistics'])).token;

describe('temp loggers API', () => {
  it('creates, lists, updates and deletes a logger', async () => {
    const token = await logisticsToken();
    const created = await request(app)
      .post('/api/temp-loggers')
      .set(bearer(token))
      .send({ logger_id: ' TL-001 ', expiration_date: '2027-03-01', issued_to: '', updated_by: 'tester' });
    expect(created.status).toBe(201);
    expect(created.body.logger_id).toBe('TL-001');
    expect(created.body.issued_to).toBeNull();
    expect(created.body.created_by).toBe('tester');

    const updated = await request(app)
      .put(`/api/temp-loggers/${created.body.id}`)
      .set(bearer(token))
      .send({ logger_id: 'TL-001', expiration_date: '2027-03-01', issued_to: 'Container MSCU1234567' });
    expect(updated.status).toBe(200);
    expect(updated.body.issued_to).toBe('Container MSCU1234567');

    const list = await request(app).get('/api/temp-loggers').set(bearer(token));
    expect(list.body).toHaveLength(1);

    const removed = await request(app).delete(`/api/temp-loggers/${created.body.id}`).set(bearer(token));
    expect(removed.status).toBe(200);
    const after = await request(app).get('/api/temp-loggers').set(bearer(token));
    expect(after.body).toHaveLength(0);
  });

  it('requires a logger ID', async () => {
    const token = await logisticsToken();
    const response = await request(app).post('/api/temp-loggers').set(bearer(token)).send({ logger_id: '  ' });
    expect(response.status).toBe(400);
  });

  it('rejects a duplicate logger ID regardless of case', async () => {
    const token = await logisticsToken();
    await request(app).post('/api/temp-loggers').set(bearer(token)).send({ logger_id: 'TL-002' });
    const duplicate = await request(app).post('/api/temp-loggers').set(bearer(token)).send({ logger_id: 'tl-002' });
    expect(duplicate.status).toBe(409);
  });

  it('blocks writes from users without the logistics module', async () => {
    const { token } = await createUser('user', ['dbm']);
    const response = await request(app).post('/api/temp-loggers').set(bearer(token)).send({ logger_id: 'TL-003' });
    expect(response.status).toBe(403);
  });
});

describe('schedules API', () => {
  it('stores the shipping line and PUP', async () => {
    const token = await logisticsToken();
    const created = await request(app)
      .post('/api/schedules')
      .set(bearer(token))
      .send({ vessel: 'MSC Anna', shipping_line: 'MSC', pol: 'Haifa', pod: 'Newark', pup: 'Ashdod' });
    expect(created.status).toBe(201);
    const fetched = await request(app).get(`/api/schedules/${created.body.id}`).set(bearer(token));
    expect(fetched.body).toMatchObject({ shipping_line: 'MSC', pup: 'Ashdod' });
  });
});
