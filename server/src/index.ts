import { app } from './app.js';
import { env } from './config/env.js';
import { database } from './db/pool.js';

function safeError(error: unknown) {
  const value = error as { code?: unknown; message?: unknown };
  const code = typeof value?.code === 'string' && /^[A-Z0-9_]+$/.test(value.code) ? value.code : 'UNKNOWN';
  return { code, message: 'MySQL verification failed' };
}

async function verifyMySqlOnStartup() {
  if (env.DB_DIALECT !== 'mysql' || env.MYSQL_BOOTSTRAP_MODE !== 'info') return;
  try {
    const version = await database.query<{ version: string }>('SELECT VERSION() AS version');
    await database.query('SELECT 1');
    console.info(`MySQL version: ${version.rows[0]?.version ?? 'unknown'}`);
    console.info('MySQL connection: OK');
  } catch (error) {
    console.error('MySQL connection: FAILED');
    console.error(safeError(error));
  }
}

async function start() {
  console.info(`Database dialect: ${env.DB_DIALECT}`);
  console.info(env.MYSQL_BOOTSTRAP_MODE ? `MySQL bootstrap mode: ${env.MYSQL_BOOTSTRAP_MODE}` : 'MySQL bootstrap mode: not set');
  await verifyMySqlOnStartup();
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
