import { database } from '../db/pool.js';

async function main() {
  if (database.dialect !== 'mysql') throw new Error('Set DB_DIALECT=mysql before running this script');
  const result = await database.query<{ version: string }>('SELECT VERSION() AS version');
  console.info(`MySQL version: ${result.rows[0]?.version ?? 'unknown'}`);
}

void main().finally(async () => database.end());
