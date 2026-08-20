import assert from 'node:assert/strict';
import test from 'node:test';
import type { Pool, PoolConnection } from 'mysql2/promise';
import { createMySqlDatabase, withTransaction } from '../src/db/pool.js';

function mysqlMock(result: unknown = [{ id: 'row-1' }]) {
  const calls: string[] = []; let releases = 0; let ends = 0; let leases = 0;
  const connection = {
    query: async (statement: string) => { calls.push(`query:${statement}`); return [[], []]; },
    execute: async (statement: string) => { calls.push(`execute:${statement}`); return [result, []]; },
    release: () => { releases += 1; }
  } as unknown as PoolConnection;
  const pool = {
    getConnection: async () => { leases += 1; return connection; },
    end: async () => { ends += 1; }
  } as unknown as Pool;
  return { database: createMySqlDatabase(pool), calls, counts: () => ({ releases, ends, leases }) };
}

test('MySQL adapter normalizes row and write results', async () => {
  const rows = mysqlMock([{ id: 'row-1' }, { id: 'row-2' }]);
  assert.deepEqual(await rows.database.query('select id from services'), { rows: [{ id: 'row-1' }, { id: 'row-2' }], rowCount: 2 });
  const write = mysqlMock({ affectedRows: 3 });
  assert.deepEqual(await write.database.query('update services set active=true'), { rows: [], rowCount: 3 });
  assert.equal(rows.counts().releases, 1);
});

test('MySQL transaction commits and releases its single leased connection', async () => {
  const mock = mysqlMock();
  await withTransaction(mock.database, async client => { await client.query('select 1'); });
  assert.equal(mock.counts().leases, 1); assert.equal(mock.counts().releases, 1);
  assert.ok(mock.calls.includes('query:START TRANSACTION')); assert.ok(mock.calls.includes('query:COMMIT')); assert.ok(!mock.calls.includes('query:ROLLBACK'));
  assert.ok(!mock.calls.includes('execute:START TRANSACTION'));
});

test('MySQL transaction rolls back and releases when its callback fails', async () => {
  const mock = mysqlMock();
  await assert.rejects(() => withTransaction(mock.database, async () => { throw new Error('callback failure'); }), /callback failure/);
  assert.equal(mock.counts().leases, 1); assert.equal(mock.counts().releases, 1); assert.ok(mock.calls.includes('query:ROLLBACK'));
});

test('MySQL pool shutdown is idempotent', async () => {
  const mock = mysqlMock();
  await Promise.all([mock.database.end(), mock.database.end(), mock.database.end()]);
  assert.equal(mock.counts().ends, 1);
});
