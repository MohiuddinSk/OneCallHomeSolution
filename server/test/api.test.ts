import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import type { Database } from '../src/db/pool.js';

async function withServer(db: Database, run: (baseUrl: string) => Promise<void>) {
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Server address unavailable');
  try { await run(`http://127.0.0.1:${address.port}`); }
  finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

test('GET /api/services returns the standard public API envelope', async () => {
  const db = { query: async () => ({ rows: [{ id: 's1', name: 'House Cleaning', slug: 'house-cleaning', description: 'Clean', starting_price: '999.00', category_id: 'c1', category_name: 'Home Cleaning', category_slug: 'home-cleaning' }], rowCount: 1 }), connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  await withServer(db, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/services`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, data: [{ id: 's1', name: 'House Cleaning', slug: 'house-cleaning', description: 'Clean', startingPrice: '999.00', category: { id: 'c1', name: 'Home Cleaning', slug: 'home-cleaning' } }] });
  });
});

test('GET /api/services/:id returns a safe not-found API error', async () => {
  const db = { query: async () => ({ rows: [], rowCount: 0 }), connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  await withServer(db, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/services/missing`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { success: false, error: { code: 'SERVICE_NOT_FOUND', message: 'Service not found' } });
  });
});

test('POST /api/bookings rejects invalid client offers before database access', async () => {
  const db = { query: async () => { throw new Error('database should not be queried'); }, connect: async () => { throw new Error('database should not be queried'); }, end: async () => {} } as unknown as Database;
  await withServer(db, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/bookings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ customerOffer: -1 }) });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid request information' } });
  });
});

test('POST /api/bookings rejects a past appointment date before database access', async () => {
  const db = { query: async () => { throw new Error('database should not be queried'); }, connect: async () => { throw new Error('database should not be queried'); }, end: async () => {} } as unknown as Database;
  await withServer(db, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/bookings`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ customerName: 'Asha Patil', customerPhone: '+919999999999', customerEmail: 'asha@example.com', address: 'Nashik Road, Nashik', serviceId: '11111111-1111-4111-8111-111111111111', requestedDate: '2000-01-01', requestedTime: '10:00' }) });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid request information' } });
  });
});
