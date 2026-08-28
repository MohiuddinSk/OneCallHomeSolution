import { readdir, readFile } from 'node:fs/promises';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { database, type Database } from '../db/pool.js';

export const whatsappDeliveryMigration = '20260828000100_whatsapp_delivery_tracking.sql';
export const whatsappDeliveryRepairMigration = '20260828000200_whatsapp_delivery_tracking_repair.sql';

export function mysqlMigrationDirectory(metaUrl = import.meta.url) { return fileURLToPath(new URL('../../../mysql/migrations/', metaUrl)); }
export async function discoverMySqlMigrations(directory = mysqlMigrationDirectory()) { return (await readdir(directory)).filter(file => /^\d+_.+\.sql$/.test(file) && !file.includes('initial_schema')).sort(); }
export async function whatsappDeliverySchema(db: Database) {
  const tables = await db.query<{ table_name: string }>("SELECT TABLE_NAME AS table_name FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='whatsapp_logs'");
  const columns = await db.query<{ column_name: string }>("SELECT COLUMN_NAME AS column_name FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='whatsapp_logs' AND COLUMN_NAME='provider_request_id'");
  return { whatsappLogsExists: Boolean(tables.rows[0]), providerRequestIdExists: Boolean(columns.rows[0]) };
}
async function repairWhatsAppDeliverySchema(db: Database) {
  const state = await whatsappDeliverySchema(db);
  if (!state.whatsappLogsExists) throw new Error('whatsapp_logs table is missing');
  if (!state.providerRequestIdExists) await db.query('ALTER TABLE whatsapp_logs ADD COLUMN provider_request_id VARCHAR(255) NULL AFTER provider_message_id');
  const indexes = await db.query<{ index_name: string }>("SELECT INDEX_NAME AS index_name FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='whatsapp_logs' AND INDEX_NAME='whatsapp_logs_provider_request_id_idx'");
  if (!indexes.rows[0]) await db.query('CREATE INDEX whatsapp_logs_provider_request_id_idx ON whatsapp_logs(provider_request_id)');
}
function safeMigrationError(error: unknown) { const value = error as { code?: unknown }; return typeof value?.code === 'string' && /^[A-Z0-9_]+$/.test(value.code) ? value.code : 'UNKNOWN'; }

export async function runMySqlMigrations(db: Database = database, directory = mysqlMigrationDirectory()) {
  if (db.dialect !== 'mysql') throw new Error('Set DB_DIALECT=mysql before running mysql:migrate');
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(128) PRIMARY KEY, applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3))');
  const files = await discoverMySqlMigrations(directory); const applied = await db.query<{ version: string }>('SELECT version FROM schema_migrations ORDER BY version');
  const appliedVersions = new Set(applied.rows.map(row => row.version)); const pending = files.filter(file => !appliedVersions.has(file));
  console.info(`MySQL migration directory: ${relative(process.cwd(), directory).replaceAll('\\', '/') || '.'}`);
  console.info('Discovered MySQL migrations:', files); console.info('Already applied migrations:', applied.rows.map(row => row.version)); console.info('Pending migrations:', pending);
  const state = await whatsappDeliverySchema(db); if (appliedVersions.has(whatsappDeliveryMigration) && !state.providerRequestIdExists) console.error('Migration ledger/schema mismatch detected.');
  for (const file of pending) {
    console.info(`Applying MySQL migration: ${file}`);
    try {
      // The original deployed delivery migration may be present in a ledger with an incomplete physical schema.
      // Execute both delivery versions through the same idempotent, information-schema guarded path.
      if (file === whatsappDeliveryMigration || file === whatsappDeliveryRepairMigration) await repairWhatsAppDeliverySchema(db);
      else { const statements = (await readFile(new URL(`../../../mysql/migrations/${file}`, import.meta.url), 'utf8')).replace(/^--.*$/gm, '').split(/;\s*(?:\r?\n|$)/).map(value => value.trim()).filter(Boolean); for (const statement of statements) await db.query(statement); }
      await db.query('INSERT INTO schema_migrations (version) VALUES (?)', [file]); console.info(`Applied MySQL migration: ${file}`);
    } catch (error) { console.error(`MySQL migration failed: ${file}`); console.error(`code: ${safeMigrationError(error)}`); throw error; }
  }
  const verified = await whatsappDeliverySchema(db); console.info('WhatsApp delivery schema:', verified);
  if (!verified.providerRequestIdExists) throw new Error('WhatsApp delivery migration verification failed: provider_request_id column is missing');
  return { files, applied: applied.rows.map(row => row.version), pending, schema: verified };
}
if (process.argv[1]?.endsWith('mysql-migrate.ts')) void runMySqlMigrations().finally(async () => database.end());
