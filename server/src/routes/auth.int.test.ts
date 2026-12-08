import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../app';
import { pool } from '../db';
import { TEST_PASSWORD, bearer, createUser, resetData } from '../test/fixtures';

beforeEach(resetData);
afterAll(() => pool.end());

describe('POST /api/auth/login', () => {
  it('returns a token, role and permissions for valid credentials', async () => {
    await createUser('user', ['pricing'], 'dana');
    const response = await request(app)
      .post('/api/auth/login')
      .send({ username: 'dana', password: TEST_PASSWORD });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ username: 'dana', role: 'user', permissions: ['pricing'] });
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects a wrong password and an unknown user the same way', async () => {
    await createUser('user', [], 'dana');
    const wrongPassword = await request(app).post('/api/auth/login').send({ username: 'dana', password: 'nope' });
    const unknownUser = await request(app).post('/api/auth/login').send({ username: 'ghost', password: 'nope' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownUser.body);
  });

  it('requires both fields', async () => {
    const response = await request(app).post('/api/auth/login').send({ username: 'dana' });
    expect(response.status).toBe(400);
  });
});

describe('POST /api/auth/verify', () => {
  it('returns the live role for a valid token', async () => {
    const { token } = await createUser('manager');
    const response = await request(app).post('/api/auth/verify').set(bearer(token));
    expect(response.status).toBe(200);
    expect(response.body.role).toBe('manager');
  });

  it('rejects a token whose account was deleted', async () => {
    const { id, token } = await createUser('user');
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    const response = await request(app).post('/api/auth/verify').set(bearer(token));
    expect(response.status).toBe(401);
  });

  it('rejects a forged token', async () => {
    const response = await request(app).post('/api/auth/verify').set(bearer('not-a-real-token'));
    expect(response.status).toBe(401);
  });
});
