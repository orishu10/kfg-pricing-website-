import dotenv from 'dotenv';
import { Client } from 'pg';
import type { TestProject } from 'vitest/node';

const connectionSettings = (database: string) => ({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  database,
});

const assertTestDatabase = (name: string) => {
  if (!/test/i.test(name)) {
    throw new Error(`Refusing to run integration tests against "${name}" — the database name must contain "test"`);
  }
};

const ensureDatabaseExists = async (name: string) => {
  const admin = new Client(connectionSettings('postgres'));
  await admin.connect();
  try {
    const existing = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (existing.rowCount === 0) await admin.query(`CREATE DATABASE "${name}"`);
  } finally {
    await admin.end();
  }
};

const resetSchema = async (name: string) => {
  const client = new Client(connectionSettings(name));
  await client.connect();
  try {
    await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  } finally {
    await client.end();
  }
};

export default async function setup(project: TestProject) {
  dotenv.config();
  Object.assign(process.env, project.config.env);
  const databaseName = process.env.DB_NAME ?? '';
  assertTestDatabase(databaseName);
  await ensureDatabaseExists(databaseName);
  await resetSchema(databaseName);
  const { runMigrations } = await import('../migrate');
  const { pool } = await import('../db');
  await runMigrations();
  await pool.end();
}
