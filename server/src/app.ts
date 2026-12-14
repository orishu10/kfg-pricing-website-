import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import customersRouter from './routes/customers';
import suppliersRouter from './routes/suppliers';
import itemsRouter from './routes/items';
import pricingRouter from './routes/pricing';
import routesRouter from './routes/routes';
import lookupsRouter from './routes/lookups';
import weeklyShipmentsRouter from './routes/weeklyShipments';
import shipmentFormatsRouter from './routes/shipmentFormats';
import schedulesRouter from './routes/schedules';
import tempLoggersRouter from './routes/tempLoggers';
import fxRouter from './routes/fx';
import authRouter from './routes/auth';
import usersRouter from './routes/users';
import versionRouter from './routes/version';
import { appVersion, APP_VERSION_HEADER } from './services/appVersion';
import { requireAuth, requireAdmin, requireInternalUser, requireModuleForWrites } from './middleware/auth';

dotenv.config();

const app = express();

const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(',').map((o) => o.trim())
  : null;

const isOriginAllowed = (origin?: string) =>
  !origin || !allowedOrigins || allowedOrigins.includes(origin);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", 'data:', 'blob:'],
        'connect-src': ["'self'"],
      },
    },
  })
);
app.use(
  cors({
    origin: (origin, callback) =>
      isOriginAllowed(origin) ? callback(null, true) : callback(new Error('Not allowed by CORS')),
    exposedHeaders: [APP_VERSION_HEADER],
  })
);
app.use(compression());
app.use(express.json());

app.use('/api', (req, res, next) => {
  res.set(APP_VERSION_HEADER, appVersion);
  if (req.method === 'GET') res.set('Cache-Control', 'private, no-cache');
  next();
});

const internalAccess = [requireAuth, requireInternalUser];
const dbmAccess = [...internalAccess, requireModuleForWrites('dbm')];
const pricingAccess = [...internalAccess, requireModuleForWrites('pricing')];
const logisticsAccess = [...internalAccess, requireModuleForWrites('logistics')];

app.use('/api/version', versionRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', requireAuth, requireAdmin, usersRouter);
app.use('/api/customers', dbmAccess, customersRouter);
app.use('/api/suppliers', dbmAccess, suppliersRouter);
app.use('/api/items', dbmAccess, itemsRouter);
app.use('/api/lookups', dbmAccess, lookupsRouter);
app.use('/api/pricing', pricingAccess, pricingRouter);
app.use('/api/routes', logisticsAccess, routesRouter);
app.use('/api/weekly-shipments', logisticsAccess, weeklyShipmentsRouter);
app.use('/api/shipment-formats', internalAccess, shipmentFormatsRouter);
app.use('/api/schedules', logisticsAccess, schedulesRouter);
app.use('/api/temp-loggers', logisticsAccess, tempLoggersRouter);
app.use('/api/fx', internalAccess, fxRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const hashedAssetCache = {
  maxAge: '1y',
  immutable: true,
  fallthrough: false,
};

const serveClientBuild = () => {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (!fs.existsSync(clientDist)) return;
  app.use('/assets', express.static(path.join(clientDist, 'assets'), hashedAssetCache));
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
};

serveClientBuild();

export default app;
