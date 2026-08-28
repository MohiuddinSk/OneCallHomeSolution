import { app } from './app.js';
import { env } from './config/env.js';
import { database } from './db/pool.js';
import { runMySqlInit } from './scripts/mysql-init.js';
import { runMySqlSeed } from './scripts/mysql-seed.js';
import { runBootstrapAdmin } from './scripts/bootstrap-admin.js';
import { runMySqlSmoke } from './scripts/mysql-smoke.js';
import { runMySqlMigrations, whatsappDeliverySchema } from './scripts/mysql-migrate.js';
import { setWhatsAppDeliverySchemaReady } from './services/whatsapp-service.js';
import { secretFingerprint } from './utils/secret-fingerprint.js';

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
  if (env.WHATSAPP_ENABLED_SOURCE === 'production-fallback') console.info('WhatsApp enabled via production configuration fallback');
  console.info('WhatsApp resolved configuration:', {
    enabled: env.WHATSAPP_ENABLED === 'true',
    enabledSource: env.WHATSAPP_ENABLED_SOURCE,
    phoneNumberIdConfigured: Boolean(env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID),
    phoneNumberIdSource: env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID_SOURCE,
    adminNumberConfigured: Boolean(env.WHATSAPP_ADMIN_NUMBER),
    adminNumberSource: env.WHATSAPP_ADMIN_NUMBER_SOURCE,
    apiKeyConfigured: Boolean(env.FAST2SMS_API_KEY),
    apiKeyFingerprint: secretFingerprint(env.FAST2SMS_API_KEY),
    templateLanguageConfigured: Boolean(env.WHATSAPP_TEMPLATE_LANGUAGE),
    templateNamesConfigured: env.WHATSAPP_TEMPLATE_NAMES_CONFIGURED
  });
  await runMySqlBootstrapMode();
  if (env.DB_DIALECT === 'mysql') {
    const schema = await whatsappDeliverySchema(database);
    console.info('WhatsApp delivery schema:', schema);
    setWhatsAppDeliverySchemaReady(schema.providerRequestIdExists);
  }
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
