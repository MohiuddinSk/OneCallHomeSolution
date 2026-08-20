import { database } from '../db/pool.js';

async function main() {
  if (database.dialect !== 'mysql') throw new Error('Set DB_DIALECT=mysql before running mysql:smoke');
  const [version, connection, categories, services] = await Promise.all([
    database.query<{ version: string }>('SELECT VERSION() AS version'), database.query('SELECT 1'),
    database.query<{ count: number }>('SELECT COUNT(*) AS count FROM service_categories'), database.query<{ count: number }>('SELECT COUNT(*) AS count FROM services')
  ]);
  void connection;
  console.info(`MySQL version: ${version.rows[0]?.version ?? 'unknown'}`);
  console.info('Connection: OK');
  console.info(`service_categories: ${categories.rows[0]?.count ?? 0}`);
  console.info(`services: ${services.rows[0]?.count ?? 0}`);
}

void main().finally(async () => database.end());
