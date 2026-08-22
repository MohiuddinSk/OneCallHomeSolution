import assert from 'node:assert/strict';
import test from 'node:test';
import type { Database } from '../src/db/pool.js';
import { createWorkerApplication } from '../src/services/worker-service.js';
import { updateWorker, workers } from '../src/services/admin-service.js';

const worker = { name: 'Ravi Kumar', phone: '+919999999999', email: 'ravi@example.com', address: 'Indira Nagar', skills: 'Electrical repairs', experience: '5 years', notes: 'Available weekends' };

test('creates and retrieves a MySQL worker application using a generated UUID', async () => {
  const calls: Array<{ sql: string; values: unknown[] }> = [];
  const db = { dialect: 'mysql', query: async (sql: string, values: unknown[] = []) => { calls.push({ sql, values }); if (sql.startsWith('select id,name')) return { rows: [{ id: values[0], ...worker, status: 'PENDING', created_at: '2026-08-22 10:00:00' }], rowCount: 1 }; return { rows: [], rowCount: 1 }; }, connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  const created = await createWorkerApplication(db, worker);
  assert.match(created.id, /^[0-9a-f-]{36}$/i); assert.equal(created.status, 'PENDING');
  assert.ok(calls[0]!.sql.includes('insert into worker_applications')); assert.ok(!calls[0]!.sql.includes('returning'));
});

test('lists workers newest first and refreshes the updated MySQL status row', async () => {
  const sql: string[] = []; let phase = 0;
  const db = { dialect: 'mysql', query: async (query: string) => { sql.push(query); phase += 1; if (phase === 1) return { rows: [{ id: 'new', created_at: '2026-08-22' }, { id: 'old', created_at: '2026-08-21' }], rowCount: 2 }; if (phase === 3) return { rows: [{ id: 'new', status: 'APPROVED' }], rowCount: 1 }; return { rows: [], rowCount: 1 }; }, connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  assert.equal((await workers(db))[0]!.id, 'new'); assert.ok(sql[0]!.includes('from worker_applications order by created_at desc'));
  assert.deepEqual(await updateWorker(db, 'new', 'APPROVED'), { id: 'new', status: 'APPROVED' });
});
