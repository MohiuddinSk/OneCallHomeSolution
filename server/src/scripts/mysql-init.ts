import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { database } from '../db/pool.js';

export async function runMySqlInit() {
  if (database.dialect !== 'mysql') throw new Error('Set DB_DIALECT=mysql before running mysql:init');
  const existing = await database.query<{ count: number }>("SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('admins','service_categories','services','bookings')");
  if (Number(existing.rows[0]?.count ?? 0) > 0) throw new Error('Refusing to initialize: One Call Home tables already exist');
  const path = fileURLToPath(new URL('../../../mysql/migrations/20260822000100_initial_schema.sql', import.meta.url));
  const schema = (await readFile(path, 'utf8')).replace(/^--.*$/gm, '');
  const statements = schema.split(/;\s*(?:\r?\n|$)/).map(value => value.trim()).filter(Boolean);
  for (const statement of statements) await database.query(statement);
  console.info('Applied MySQL migration: 20260822000100_initial_schema.sql');
}

if (process.argv[1]?.endsWith('mysql-init.ts')) void runMySqlInit().finally(async () => database.end());
