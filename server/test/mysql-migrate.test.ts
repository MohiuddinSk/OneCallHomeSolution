import assert from 'node:assert/strict';
import test from 'node:test';
import type { Database } from '../src/db/pool.js';
import { discoverMySqlMigrations, mysqlMigrationDirectory, runMySqlMigrations, whatsappDeliveryMigration, whatsappDeliveryRepairMigration } from '../src/scripts/mysql-migrate.js';

test('discovers delivery migrations and resolves the production dist migration directory', async () => {
  const files = await discoverMySqlMigrations();
  assert.ok(files.includes(whatsappDeliveryMigration)); assert.ok(files.includes(whatsappDeliveryRepairMigration));
  assert.match(mysqlMigrationDirectory('file:///C:/app/server/dist/scripts/mysql-migrate.js').replaceAll('\\', '/'), /^C:\/app\/mysql\/migrations\/$/);
});

function migrationDb(options: { column: boolean; index: boolean; applied: string[]; fail?: boolean }) {
  let column = options.column; let index = options.index; const ledger = [...options.applied]; const statements: string[] = [];
  const db = { dialect: 'mysql' as const, async query(text: unknown, values?: readonly unknown[]) {
    const statement = String(text); statements.push(statement);
    if (statement.includes('INFORMATION_SCHEMA.TABLES')) return { rows: [{ table_name: 'whatsapp_logs' }], rowCount: 1 };
    if (statement.includes('INFORMATION_SCHEMA.COLUMNS')) return { rows: column ? [{ column_name: 'provider_request_id' }] : [], rowCount: column ? 1 : 0 };
    if (statement.includes('INFORMATION_SCHEMA.STATISTICS')) return { rows: index ? [{ index_name: 'whatsapp_logs_provider_request_id_idx' }] : [], rowCount: index ? 1 : 0 };
    if (statement.startsWith('SELECT version')) return { rows: ledger.map(version => ({ version })), rowCount: ledger.length };
    if (statement.startsWith('ALTER TABLE whatsapp_logs ADD COLUMN')) { if (options.fail) { const error = Object.assign(new Error('failed'), { code: 'ER_BAD_FIELD_ERROR' }); throw error; } column = true; return { rows: [], rowCount: 1 }; }
    if (statement.startsWith('CREATE INDEX')) { index = true; return { rows: [], rowCount: 1 }; }
    if (statement.startsWith('INSERT INTO schema_migrations')) { ledger.push(String(values?.[0])); return { rows: [], rowCount: 1 }; }
    return { rows: [], rowCount: 1 };
  }, async connect() { throw new Error('not used'); }, async end() {} } as Database;
  return { db, ledger, statements, state: () => ({ column, index }) };
}

test('repair migration safely repairs a ledger/schema mismatch and records only after success', async () => {
  const fake = migrationDb({ column: false, index: false, applied: ['20260824000100_whatsapp_logs.sql', whatsappDeliveryMigration] });
  await runMySqlMigrations(fake.db);
  assert.deepEqual(fake.state(), { column: true, index: true }); assert.ok(fake.ledger.includes(whatsappDeliveryRepairMigration));
  assert.equal(fake.statements.filter(value => value.startsWith('ALTER TABLE whatsapp_logs ADD COLUMN')).length, 1);
  const existing = migrationDb({ column: true, index: true, applied: ['20260824000100_whatsapp_logs.sql', whatsappDeliveryMigration] });
  await runMySqlMigrations(existing.db);
  assert.equal(existing.statements.some(value => value.startsWith('ALTER TABLE whatsapp_logs ADD COLUMN')), false);
  assert.equal(existing.statements.some(value => value.startsWith('CREATE INDEX')), false);
});

test('a failed repair is not written to the migration ledger and missing schema fails verification', async () => {
  const failed = migrationDb({ column: false, index: false, applied: ['20260824000100_whatsapp_logs.sql', whatsappDeliveryMigration], fail: true });
  await assert.rejects(() => runMySqlMigrations(failed.db)); assert.equal(failed.ledger.includes(whatsappDeliveryRepairMigration), false);
  const files = await discoverMySqlMigrations();
  const absent = migrationDb({ column: false, index: false, applied: files });
  await assert.rejects(() => runMySqlMigrations(absent.db), /provider_request_id column is missing/);
});
