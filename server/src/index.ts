import { app } from './app.js';
import { env } from './config/env.js';
import { database } from './db/pool.js';

function safeError(error: unknown) {
  const value = error as { code?: unknown; message?: unknown };
  const code = typeof value?.code === 'string' ? value.code : 'UNKNOWN';
  const message = typeof value?.message === 'string' ? value.message
    .replace(/([a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:)[^\s@/]+@/gi, '$1[REDACTED]@')
    .replace(/\b(password|secret|token|api[_-]?key)\s*[=:]\s*\S+/gi, '$1=[REDACTED]') : 'MySQL verification failed';
  return { code, message };
}

async function verifyMySqlOnStartup() {
  if (env.DB_DIALECT !== 'mysql' || env.MYSQL_BOOTSTRAP_MODE !== 'info') return;
  try {
    const version = await database.query<{ version: string }>('SELECT VERSION() AS version');
    await database.query('SELECT 1');
    console.info('MySQL verification', { version: version.rows[0]?.version ?? 'unknown', connection: 'OK' });
  } catch (error) {
    console.error('MySQL verification', { connection: 'FAILED', ...safeError(error) });
  }
}

async function start() {
  await verifyMySqlOnStartup();
  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.info(`Server listening on port ${env.PORT}`);
  });

  async function shutdown() {
    server.close();
    await database.end();
  }

  process.once('SIGINT', () => { void shutdown(); });
  process.once('SIGTERM', () => { void shutdown(); });
}

void start();
