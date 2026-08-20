import assert from 'node:assert/strict';
import test from 'node:test';
import type { TransactionClient } from '../src/db/pool.js';
import { nextMySqlOrderId } from '../src/services/booking-service.js';

test('MySQL order counter reads the connection-local sequence and preserves the order-ID format', async () => {
  const calls: string[] = []; let sequence = 41;
  const client = { dialect: 'mysql', query: async (statement: unknown) => { calls.push(String(statement)); if (String(statement).startsWith('select LAST_INSERT_ID')) return { rows: [{ last_sequence: ++sequence }], rowCount: 1 }; return { rows: [], rowCount: 1 }; }, release() {} } as unknown as TransactionClient;
  const [first, second] = await Promise.all([nextMySqlOrderId(client), nextMySqlOrderId(client)]);
  assert.match(first, /^OC-\d{8}-0042$/); assert.match(second, /^OC-\d{8}-0043$/);
  assert.ok(calls.every(sql => sql.includes('LAST_INSERT_ID') || sql.startsWith('select LAST_INSERT_ID')));
});
