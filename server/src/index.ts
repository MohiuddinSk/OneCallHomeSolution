import { app } from './app.js';
import { env } from './config/env.js';
import { database } from './db/pool.js';
import { runMySqlInit } from './scripts/mysql-init.js';
import { runMySqlSeed } from './scripts/mysql-seed.js';
import { runBootstrapAdmin } from './scripts/bootstrap-admin.js';
import { runMySqlSmoke } from './scripts/mysql-smoke.js';
import { runMySqlMigrations } from './scripts/mysql-migrate.js';

function safeError(error: unknown) {
  const value = error as { code?: unknown; message?: unknown };
  const code = typeof value?.code === 'string' && /^[A-Z0-9_]+$/.test(value.code) ? value.code : 'UNKNOWN';
  return { code, message: 'MySQL verification failed' };
}

async function runMySqlBootstrapMode() {
  if (env.DB_DIALECT !== 'mysql' || !env.MYSQL_BOOTSTRAP_MODE) return;
  try {
    if (env.MYSQL_BOOTSTRAP_MODE === 'init') { await runMySqlInit(); return; }
    if (env.MYSQL_BOOTSTRAP_MODE === 'seed') { await runMySqlSeed(); return; }
    if (env.MYSQL_BOOTSTRAP_MODE === 'bootstrap-admin') { await runBootstrapAdmin(); return; }
    if (env.MYSQL_BOOTSTRAP_MODE === 'smoke') { await runMySqlSmoke(); return; }
    if (env.MYSQL_BOOTSTRAP_MODE === 'migrate') { await runMySqlMigrations(); return; }
    const version = await database.query<{ version: string }>('SELECT VERSION() AS version');
    await database.query('SELECT 1');
    console.info(`MySQL version: ${version.rows[0]?.version ?? 'unknown'}`);
    console.info('MySQL connection: OK');
  } catch (error) {
    console.error(`MySQL bootstrap ${env.MYSQL_BOOTSTRAP_MODE}: FAILED`);
    console.error(safeError(error));
    if (env.MYSQL_BOOTSTRAP_MODE === 'migrate') throw error;
  }
}

async function start() {
  console.info(`Database dialect: ${env.DB_DIALECT}`);
  console.info(env.MYSQL_BOOTSTRAP_MODE ? `MySQL bootstrap mode: ${env.MYSQL_BOOTSTRAP_MODE}` : 'MySQL bootstrap mode: not set');
  console.info('Raw WhatsApp environment:', {
    whatsappEnabledPresent: process.env.WHATSAPP_ENABLED !== undefined,
    whatsappEnabledNonEmpty: Boolean(process.env.WHATSAPP_ENABLED),
    whatsappEnabledIsExactTrue: process.env.WHATSAPP_ENABLED === 'true',
    phoneNumberIdPresent: process.env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID !== undefined,
    phoneNumberIdNonEmpty: Boolean(process.env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID),
    adminNumberPresent: process.env.WHATSAPP_ADMIN_NUMBER !== undefined,
    adminNumberNonEmpty: Boolean(process.env.WHATSAPP_ADMIN_NUMBER)
  });
  console.info(`WhatsApp enabled: ${env.WHATSAPP_ENABLED}`);
  console.info('WhatsApp configuration:', {
    phoneNumberIdConfigured: Boolean(env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID),
    adminNumberConfigured: Boolean(env.WHATSAPP_ADMIN_NUMBER),
    templateLanguageConfigured: Boolean(env.WHATSAPP_TEMPLATE_LANGUAGE),
    bookingReceivedTemplateConfigured: Boolean(env.WHATSAPP_TEMPLATE_BOOKING_RECEIVED),
    newBookingAdminTemplateConfigured: Boolean(env.WHATSAPP_TEMPLATE_NEW_BOOKING_ADMIN),
    bookingConfirmedTemplateConfigured: Boolean(env.WHATSAPP_TEMPLATE_BOOKING_CONFIRMED),
    customerOfferAdminTemplateConfigured: Boolean(env.WHATSAPP_TEMPLATE_CUSTOMER_OFFER_ADMIN),
    adminCounterOfferTemplateConfigured: Boolean(env.WHATSAPP_TEMPLATE_ADMIN_COUNTER_OFFER),
    bookingCompletedTemplateConfigured: Boolean(env.WHATSAPP_TEMPLATE_BOOKING_COMPLETED),
    apiKeyConfigured: Boolean(env.FAST2SMS_API_KEY)
  });
  await runMySqlBootstrapMode();
  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.info(`Server listening on port ${env.PORT}`);
  });

  let shutdownPromise: Promise<void> | null = null;
  const shutdown = () => shutdownPromise ??= new Promise<void>((resolve) => {
    server.close(() => resolve());
  }).then(() => database.end());

  process.once('SIGINT', () => { void shutdown(); });
  process.once('SIGTERM', () => { void shutdown(); });
}

void start();
