import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db';
import type { AppModule, UserRole } from '../middleware/auth';

export const TEST_PASSWORD = 'correct-horse-battery';

export const resetData = async () => {
  await pool.query(
    'TRUNCATE users, customers, suppliers, items, pricing, pricing_history, schedules, temp_loggers, weekly_shipments RESTART IDENTITY CASCADE',
  );
};

interface CreatedUser {
  id: number;
  username: string;
  token: string;
}

export const createUser = async (
  role: UserRole,
  permissions: AppModule[] = [],
  username = `${role}-${permissions.join('-') || 'none'}`,
): Promise<CreatedUser> => {
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 4);
  const result = await pool.query(
    'INSERT INTO users (username, password_hash, role, permissions) VALUES ($1, $2, $3, $4) RETURNING id',
    [username, passwordHash, role, JSON.stringify(permissions)],
  );
  const id: number = result.rows[0].id;
  const token = jwt.sign({ id, username }, process.env.JWT_SECRET as string, { expiresIn: '1h' });
  return { id, username, token };
};

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const createPricingParties = async () => {
  await pool.query("INSERT INTO customers (id, name, currency) VALUES ('C01', 'Test Customer', 'USD')");
  await pool.query("INSERT INTO suppliers (id, name, currency) VALUES ('S01', 'Test Supplier', 'EUR')");
  const item = await pool.query(
    "INSERT INTO items (name, supplier_id, size) VALUES ('Test Item', 'S01', '1kg') RETURNING id",
  );
  return { customerId: 'C01', itemId: item.rows[0].id as string };
};
