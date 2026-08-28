import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { database, sql, type Database } from './db/pool.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { bookingsRouter } from './routes/bookings.js';
import { servicesRouter } from './routes/services.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';
import { contactRouter } from './routes/contact.js';
import { workersRouter } from './routes/workers.js';
import { fast2SmsWebhookRouter } from './routes/fast2sms-webhook.js';

export function createApp(db: Database = database) {
  const app = express();
  const clientDist = fileURLToPath(new URL('../../client/dist/', import.meta.url));

  app.disable('x-powered-by');
  // Render terminates TLS at one reverse proxy before requests reach Express.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.get('/health', async (_request, response) => {
    try { await db.query(sql('select 1', 'select 1')); response.status(200).json({ status: 'ok', database: 'up' }); }
    catch { response.status(503).json({ status: 'degraded', database: 'down' }); }
  });
  app.use('/api/services', servicesRouter(db));
  app.use('/api/contact', contactRouter(db));
  app.use('/api/workers', workersRouter(db));
  app.use('/api/bookings', bookingsRouter(db));
  app.use('/api/auth', authRouter(db));
  app.use('/api/admin', adminRouter(db));
  app.use('/api/webhooks/fast2sms/whatsapp', fast2SmsWebhookRouter(db));
  if (env.NODE_ENV === 'production') {
    app.use(express.static(clientDist, { index: false }));
    app.get('/{*splat}', (_request, response) => response.sendFile('index.html', { root: clientDist }));
  }
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export const app = createApp();
