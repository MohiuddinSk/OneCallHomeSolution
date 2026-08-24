import assert from 'node:assert/strict';
import test from 'node:test';
import type { Database } from '../src/db/pool.js';
import { createWorkerApplication } from '../src/services/worker-service.js';
import { updateWorker, workers } from '../src/services/admin-service.js';

const worker = { name: 'Ravi Kumar', phone: '+919999999999', email: 'ravi@example.com', address: 'Indira Nagar', skills: 'Electrical repairs', experience: '5 years', notes: 'Available weekends' };
function mysqlSql(statement: unknown) { return (typeof statement === 'object' && statement !== null && 'mysql' in statement ? String((statement as { mysql: unknown }).mysql) : String(statement)).toLowerCase().replace(/\s+/g, ' ').trim(); }

test('creates and retrieves a MySQL worker application using a generated UUID', async () => {
  const calls: Array<{ sql: string; values: unknown[] }> = []; let insertedId: unknown;
  const db = { dialect: 'mysql', query: async (statement: unknown, values: unknown[] = []) => { const sql = mysqlSql(statement); calls.push({ sql, values }); if (sql.includes('insert into worker_applications')) insertedId = values[0]; if (sql.includes('from worker_applications') && sql.includes('where id=?')) return { rows: [{ id: insertedId, ...worker, status: 'PENDING', created_at: '2026-08-22 10:00:00' }], rowCount: 1 }; return { rows: [], rowCount: 1 }; }, connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  const created = await createWorkerApplication(db, worker);
  assert.match(created.id, /^[0-9a-f-]{36}$/i); assert.equal(created.status, 'PENDING');
  assert.ok(calls[0]!.sql.includes('insert into worker_applications')); assert.ok(!calls[0]!.sql.includes('returning'));
});

test('lists workers newest first and refreshes the updated MySQL status row', async () => {
  const sql: string[] = []; let updatedId: unknown; let updatedStatus: unknown;
  const db = { dialect: 'mysql', query: async (statement: unknown, values: unknown[] = []) => { const query = mysqlSql(statement); sql.push(query); if (query.includes('from worker_applications') && query.includes('order by created_at desc')) return { rows: [{ id: 'new', created_at: '2026-08-22' }, { id: 'old', created_at: '2026-08-21' }], rowCount: 2 }; if (query.startsWith('update worker_applications')) { updatedStatus = values[0]; updatedId = values[1]; return { rows: [], rowCount: 1 }; } if (query.includes('from worker_applications') && query.includes('where id=?')) return { rows: [{ id: updatedId, status: updatedStatus }], rowCount: 1 }; return { rows: [], rowCount: 1 }; }, connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  assert.equal((await workers(db))[0]!.id, 'new'); assert.ok(sql[0]!.includes('from worker_applications order by created_at desc'));
  assert.deepEqual(await updateWorker(db, 'new', 'APPROVED'), { id: 'new', status: 'APPROVED' });
});
