import assert from 'node:assert/strict';
import test from 'node:test';
import type { Database, TransactionClient } from '../src/db/pool.js';
import { runMySqlSeed } from '../src/scripts/mysql-seed.js';

test('MySQL static catalog seed inserts once and updates idempotently through parameterized queries', async () => {
  const categories = new Map<string, string>(); const services = new Map<string, string>(); const commands: string[] = []; const prepared: string[] = [];
  const client = {
    dialect: 'mysql' as const,
    command: async (text: string) => { commands.push(text); }, release() {},
    query: async (text: unknown, values: readonly unknown[] = []) => {
      const statement = String(text); prepared.push(statement);
      if (statement === 'select id from service_categories where slug=?') { const id = categories.get(String(values[0])); return { rows: id ? [{ id }] : [], rowCount: id ? 1 : 0 }; }
      if (statement === 'select id from services where slug=?') { const id = services.get(String(values[0])); return { rows: id ? [{ id }] : [], rowCount: id ? 1 : 0 }; }
      if (statement.startsWith('insert into service_categories')) categories.set(String(values[2]), String(values[0]));
      if (statement.startsWith('insert into services')) services.set(String(values[3]), String(values[0]));
      return { rows: [], rowCount: 1 };
    }
  } as unknown as TransactionClient;
  const db = { dialect: 'mysql' as const, query: client.query, connect: async () => client, end: async () => {} } as Database;
  await runMySqlSeed(db); await runMySqlSeed(db);
  assert.equal(categories.size, 8); assert.equal(services.size, 44);
  assert.deepEqual(commands.filter(value => value === 'START TRANSACTION'), ['START TRANSACTION', 'START TRANSACTION']);
  assert.ok(prepared.every(value => !['START TRANSACTION', 'COMMIT', 'ROLLBACK'].includes(value)));
});
