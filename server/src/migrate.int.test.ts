import fs from 'fs';
import path from 'path';
import { afterAll, describe, expect, it } from 'vitest';
import { pool } from './db';
import { runMigrations } from './migrate';

afterAll(() => pool.end());

describe('runMigrations', () => {
  it('applied every SQL file in db/ to the fresh test database', async () => {
    const sqlFiles = fs.readdirSync(path.resolve(__dirname, '../../db')).filter((file) => file.endsWith('.sql'));
    const applied = await pool.query('SELECT filename FROM schema_migrations');
    expect(applied.rows.map((row) => row.filename).sort()).toEqual(sqlFiles.sort());
  });

  it('is a no-op when run again', async () => {
    const before = await pool.query('SELECT count(*)::int AS total FROM schema_migrations');
    await runMigrations();
    const after = await pool.query('SELECT count(*)::int AS total FROM schema_migrations');
    expect(after.rows[0].total).toBe(before.rows[0].total);
  });
});
