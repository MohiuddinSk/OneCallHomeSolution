import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { database } from '../db/pool.js';

export async function runMySqlMigrations() {
  if (database.dialect !== 'mysql') throw new Error('Set DB_DIALECT=mysql before running mysql:migrate');
  await database.query('CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(128) PRIMARY KEY, applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3))');
  const directory = fileURLToPath(new URL('../../../mysql/migrations/', import.meta.url));
  const files = (await readdir(directory)).filter(file => /^\d+_.+\.sql$/.test(file) && !file.includes('initial_schema')).sort();
  for (const file of files) {
    const applied = await database.query<{ version: string }>('SELECT version FROM schema_migrations WHERE version=?', [file]);
    if (applied.rows[0]) continue;
    const statements = (await readFile(new URL(`../../../mysql/migrations/${file}`, import.meta.url), 'utf8')).replace(/^--.*$/gm, '').split(/;\s*(?:\r?\n|$)/).map(value => value.trim()).filter(Boolean);
    for (const statement of statements) await database.query(statement);
    await database.query('INSERT INTO schema_migrations (version) VALUES (?)', [file]);
    console.info(`Applied MySQL migration: ${file}`);
  }
}
if (process.argv[1]?.endsWith('mysql-migrate.ts')) void runMySqlMigrations().finally(async () => database.end());
