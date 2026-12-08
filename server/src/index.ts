import { pool } from './db';
import { runMigrations } from './migrate';
import { startRouteExpiryNotifier } from './services/routeExpiryNotifier';
import app from './app';

const PORT = process.env.PORT || 3001;

const connectDatabase = async () => {
  const client = await pool.connect();
  await client.query('SELECT 1');
  client.release();
};

const start = async () => {
  if (!process.env.JWT_SECRET) {
    console.error('✗ JWT_SECRET is not set — refusing to start');
    process.exit(1);
  }

  try {
    await connectDatabase();
    console.log('✓ Database connected');
  } catch (err) {
    console.error('✗ Database connection failed:', err);
    process.exit(1);
  }

  try {
    await runMigrations();
  } catch (err) {
    console.error('✗ Migrations failed (starting anyway):', err);
  }

  startRouteExpiryNotifier();

  app.listen(PORT, () => {
    console.log(`✓ Server running on http://localhost:${PORT}`);
  });
};

start();
