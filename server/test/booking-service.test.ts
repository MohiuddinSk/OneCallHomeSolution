import assert from 'node:assert/strict';
import test from 'node:test';
import type { PoolClient } from 'pg';
import type { Database } from '../src/db/pool.js';
import { ApiError } from '../src/errors.js';
import { createBooking, getTracking, addNegotiation, selectAlternativeSlot } from '../src/services/booking-service.js';
import { getService, listServices } from '../src/services/service-service.js';

type Reply = { rows: Record<string, unknown>[]; rowCount?: number };
function transactionDb(replies: Reply[]) {
  const calls: string[] = []; const parameters: unknown[][] = [];
  const client = { query: async (sql: string, params?: unknown[]) => { calls.push(sql); parameters.push(params ?? []); if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return { rows: [], rowCount: 0 }; const reply = replies.shift() ?? { rows: [] }; return { rows: reply.rows, rowCount: reply.rowCount ?? reply.rows.length }; }, release() {} } as unknown as PoolClient;
  return { db: { connect: async () => client, query: async () => ({ rows: [], rowCount: 0 }), end: async () => {} } as Database, calls, parameters };
}

const input = { customerName: 'Asha Patil', customerPhone: '+919999999999', customerEmail: 'asha@example.com', houseUnit: 'Flat 302', buildingStreet: 'Al Noor Apartment, MG Road', areaLocality: 'Mumbra', landmark: 'Near City Hospital', city: 'Thane', serviceId: '11111111-1111-4111-8111-111111111111', requestedDate: '2026-08-20', requestedTime: '10:00', customerOffer: 800, negotiationMessage: 'Please consider this budget.' };

test('lists only presented active service data', async () => {
  const db = { query: async () => ({ rows: [{ id: 's1', name: 'House Cleaning', slug: 'house-cleaning', description: 'Clean', starting_price: '999.00', category_id: 'c1', category_name: 'Home Cleaning', category_slug: 'home-cleaning' }], rowCount: 1 }) } as Database;
  assert.deepEqual(await listServices(db), [{ id: 's1', name: 'House Cleaning', slug: 'house-cleaning', description: 'Clean', startingPrice: '999.00', category: { id: 'c1', name: 'Home Cleaning', slug: 'home-cleaning' } }]);
});

test('returns a safe not-found error for a missing service', async () => {
  const db = { query: async () => ({ rows: [], rowCount: 0 }) } as Database;
  await assert.rejects(() => getService(db, 'missing'), (error: unknown) => error instanceof ApiError && error.code === 'SERVICE_NOT_FOUND');
});

test('creates booking and initial negotiation atomically without a client order ID', async () => {
  const { db, calls, parameters } = transactionDb([
    { rows: [{ starting_price: '999.00', active: true }] },
    { rows: [{ id: 'b1', order_id: 'OC-20260813-0001', booking_status: 'NEGOTIATING', negotiation_status: 'CUSTOMER_OFFERED', original_price: '999.00', customer_offer: '800.00', requested_date: '2026-08-20', requested_time: '10:00:00' }] },
    { rows: [] }
  ]);
  const result = await createBooking(db, input);
  assert.equal(result.orderId, 'OC-20260813-0001');
  assert.ok(calls.some((sql) => sql.includes('insert into public.booking_negotiations')));
  assert.ok(!calls.some((sql) => sql.includes('(order_id')));
  assert.ok(parameters.some((params) => params.includes('Flat 302, Al Noor Apartment, MG Road, Mumbra, Near City Hospital, Thane')));
  assert.equal(calls[0], 'BEGIN');
  assert.equal(calls.at(-1), 'COMMIT');
});

test('rejects inactive services and rolls back the transaction', async () => {
  const { db, calls } = transactionDb([{ rows: [{ starting_price: '999.00', active: false }] }]);
  await assert.rejects(() => createBooking(db, input), (error: unknown) => error instanceof ApiError && error.code === 'SERVICE_INACTIVE');
  assert.equal(calls.at(-1), 'ROLLBACK');
});

test('tracks only a booking matching the supplied phone', async () => {
  const responses: Reply[] = [{ rows: [{ order_id: 'OC-20260813-0001', booking_status: 'PENDING', negotiation_status: 'NOT_REQUESTED', payment_status: 'UNPAID', original_price: '999.00', customer_offer: null, counter_price: null, accepted_price: null, requested_date: '2026-08-20', requested_time: '10:00:00', confirmed_date: null, confirmed_time: null, service_name: 'House Cleaning', category_name: 'Home Cleaning' }] }, { rows: [] }, { rows: [] }];
  const db = { query: async () => { const reply = responses.shift()!; return { ...reply, rowCount: reply.rows.length }; } } as Database;
  const result = await getTracking(db, 'OC-20260813-0001', '+919999999999');
  assert.equal(result.order_id, 'OC-20260813-0001');
  assert.deepEqual(result.negotiations, []);
});

test('does not disclose a booking when order ID and phone do not match', async () => {
  const db = { query: async () => ({ rows: [], rowCount: 0 }) } as Database;
  await assert.rejects(() => getTracking(db, 'OC-20260813-0001', '+910000000000'), (error: unknown) => error instanceof ApiError && error.code === 'BOOKING_NOT_FOUND');
});

test('appends a customer negotiation instead of overwriting history', async () => {
  const { db, calls } = transactionDb([{ rows: [{ id: 'b1', order_id: 'OC-20260813-0001', booking_status: 'PENDING', negotiation_status: 'NOT_REQUESTED', original_price: '999.00', customer_offer: null, counter_price: null, requested_date: '2026-08-20', requested_time: '10:00:00' }] }, { rows: [] }, { rows: [] }]);
  const result = await addNegotiation(db, 'OC-20260813-0001', { phone: '+919999999999', offeredPrice: 850 });
  assert.equal(result.status, 'NEGOTIATING');
  assert.ok(calls.some((sql) => sql.includes('insert into public.booking_negotiations')));
});

test('rejects a slot that is not owned by the booking', async () => {
  const { db } = transactionDb([{ rows: [{ id: 'b1', order_id: 'OC-20260813-0001', booking_status: 'AWAITING_CUSTOMER', negotiation_status: 'ADMIN_COUNTERED', original_price: '999.00', customer_offer: null, counter_price: '900.00', requested_date: '2026-08-20', requested_time: '10:00:00' }] }, { rows: [] }]);
  await assert.rejects(() => selectAlternativeSlot(db, 'OC-20260813-0001', { phone: '+919999999999', slotId: '11111111-1111-4111-8111-111111111111' }), (error: unknown) => error instanceof ApiError && error.code === 'SLOT_NOT_AVAILABLE');
});
