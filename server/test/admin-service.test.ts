import assert from 'node:assert/strict';
import test from 'node:test';
import type { PoolClient } from 'pg';
import type { Database } from '../src/db/pool.js';
import { ApiError } from '../src/errors.js';
import { addAdminSlot, completeBooking, confirmBooking, counterBooking, deleteCompletedBooking, listAdminBookings, rejectBooking, sendBookingReminder, updateAdminService, updateAdminServicesBulk } from '../src/services/admin-service.js';

type Reply = { rows: Record<string, unknown>[]; rowCount?: number };
function transactionDb(replies: Reply[]) {
  const calls: string[] = [];
  const client = { query: async (sql: string) => { calls.push(sql); if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return { rows: [], rowCount: 0 }; const reply = replies.shift() ?? { rows: [] }; return { rows: reply.rows, rowCount: reply.rowCount ?? reply.rows.length }; }, release() {} } as unknown as PoolClient;
  return { db: { connect: async () => client, query: async () => ({ rows: [], rowCount: 0 }), end: async () => {} } as Database, calls };
}
const booking = { id: 'booking-1', order_id: 'OC-20260813-0001', booking_status: 'PENDING' };

test('lists admin booking data with parameterized status and search filters', async () => {
  const calls: unknown[][] = [];
  const db = { query: async (_sql: string, values: unknown[]) => { calls.push(values); return { rows: [{ order_id: booking.order_id }], rowCount: 1 }; }, connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  assert.equal((await listAdminBookings(db, { status: 'PENDING', search: 'Asha' }))[0]!.order_id, booking.order_id);
  assert.deepEqual(calls[0], ['PENDING', '%Asha%']);
});

test('confirms an eligible booking transactionally and records the accepted price in immutable history', async () => {
  const { db, calls } = transactionDb([{ rows: [booking] }, { rows: [] }, { rows: [] }, { rows: [] }]);
  assert.deepEqual(await confirmBooking(db, booking.order_id, { acceptedPrice: 900, confirmedDate: '2026-08-20', confirmedTime: '10:00' }), { orderId: booking.order_id, status: 'CONFIRMED' });
  assert.ok(calls.some(sql => sql.includes('insert into public.booking_negotiations')));
  assert.ok(calls.some(sql => sql.includes("booking_status='CONFIRMED'")));
  assert.equal(calls.at(-1), 'COMMIT');
});

test('does not confirm a booking when the requested appointment conflicts', async () => {
  const { db, calls } = transactionDb([{ rows: [booking] }, { rows: [{ exists: true }] }]);
  await assert.rejects(() => confirmBooking(db, booking.order_id, { acceptedPrice: 900, confirmedDate: '2026-08-20', confirmedTime: '10:00' }), (error: unknown) => error instanceof ApiError && error.code === 'SLOT_CONFLICT');
  assert.equal(calls.at(-1), 'ROLLBACK');
});

test('rejects only valid booking states', async () => {
  const { db } = transactionDb([{ rows: [{ ...booking, booking_status: 'CONFIRMED' }] }]);
  await assert.rejects(() => rejectBooking(db, booking.order_id, 'No capacity'), (error: unknown) => error instanceof ApiError && error.code === 'INVALID_BOOKING_STATE');
});

test('counter offers append a negotiation record and wait for the customer', async () => {
  const { db, calls } = transactionDb([{ rows: [booking] }, { rows: [] }, { rows: [] }]);
  const result = await counterBooking(db, booking.order_id, { counterPrice: 850, message: 'Best available rate' });
  assert.equal(result.orderId, booking.order_id); assert.equal(result.status, 'AWAITING_CUSTOMER'); assert.match(result.negotiationId, /^[0-9a-f-]{36}$/i);
  assert.ok(calls.some(sql => sql.includes('insert into public.booking_negotiations')));
  assert.ok(calls.some(sql => sql.includes("booking_status='AWAITING_CUSTOMER'")));
});

test('proposes an alternative slot after server-side conflict checking', async () => {
  const { db, calls } = transactionDb([{ rows: [booking] }, { rows: [] }, { rows: [{ id: 'slot-1', status: 'PROPOSED' }] }]);
  assert.equal((await addAdminSlot(db, booking.order_id, { date: '2026-08-21', startTime: '11:00', endTime: '12:00' })).id, 'slot-1');
  assert.ok(calls.some(sql => sql.includes('booking_alternative_slots')));
});

test('service updates can clear a starting price without changing activation state', async () => {
  let received: unknown[] = [];
  const db = { query: async (_sql: string, values: unknown[] = []) => { received = values; return { rows: [{ id: 'service-1', starting_price: null, active: true }], rowCount: 1 }; }, connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  await updateAdminService(db, 'service-1', { startingPrice: null });
  assert.deepEqual(received, [true, null, false, false, 'service-1']);
});

test('bulk service updates commit every service in one transaction', async () => {
  const { db, calls } = transactionDb([{ rows: [], rowCount: 1 }, { rows: [], rowCount: 1 }, { rows: [{ id: 's1' }, { id: 's2' }] }]);
  assert.equal((await updateAdminServicesBulk(db, [{ id: '11111111-1111-4111-8111-111111111111', startingPrice: 349, active: true }, { id: '22222222-2222-4222-8222-222222222222', startingPrice: null, active: false }])).length, 2);
  assert.equal(calls.filter((sql) => sql === 'BEGIN').length, 1); assert.equal(calls.filter((sql) => sql === 'COMMIT').length, 1);
});

test('bulk service updates roll back when a requested service is missing', async () => {
  const { db, calls } = transactionDb([{ rows: [], rowCount: 1 }, { rows: [], rowCount: 0 }]);
  await assert.rejects(() => updateAdminServicesBulk(db, [{ id: '11111111-1111-4111-8111-111111111111', startingPrice: 349, active: true }, { id: '22222222-2222-4222-8222-222222222222', startingPrice: 599, active: true }]), (error: unknown) => error instanceof ApiError && error.code === 'SERVICE_NOT_FOUND');
  assert.equal(calls.filter((sql) => sql === 'ROLLBACK').length, 1);
});

test('marks only confirmed bookings as completed', async () => {
  const { db, calls } = transactionDb([{ rows: [{ ...booking, booking_status: 'CONFIRMED' }] }, { rows: [] }]);
  assert.deepEqual(await completeBooking(db, booking.order_id), { orderId: booking.order_id, status: 'COMPLETED' });
  assert.ok(calls.some(sql => sql.includes("booking_status='COMPLETED'")));
});

test('rejects completion for bookings that are not confirmed', async () => {
  const { db } = transactionDb([{ rows: [booking] }]);
  await assert.rejects(() => completeBooking(db, booking.order_id), (error: unknown) => error instanceof ApiError && error.code === 'INVALID_BOOKING_STATE');
});

test('deletes only completed bookings and removes the booking row', async () => {
  const { db, calls } = transactionDb([
    { rows: [{ ...booking, booking_status: 'COMPLETED', id: 'booking-1' }] },
    { rows: [{ payment_screenshot_path: null }] },
    { rows: [] }
  ]);
  assert.deepEqual(await deleteCompletedBooking(db, booking.order_id), { orderId: booking.order_id, deleted: true });
  assert.ok(calls.some(sql => sql.includes('delete from public.bookings')));
});

test('rejects deletion for bookings that are not completed', async () => {
  const { db } = transactionDb([{ rows: [{ ...booking, booking_status: 'CONFIRMED' }] }]);
  await assert.rejects(() => deleteCompletedBooking(db, booking.order_id), (error: unknown) => error instanceof ApiError && error.code === 'INVALID_BOOKING_STATE');
});

test('sends reminders only for confirmed bookings', async () => {
  const db = { query: async () => ({ rows: [{ booking_status: 'PENDING' }], rowCount: 1 }), connect: async () => { throw new Error('unused'); }, end: async () => {} } as unknown as Database;
  await assert.rejects(() => sendBookingReminder(db, booking.order_id), (error: unknown) => error instanceof ApiError && error.code === 'INVALID_BOOKING_STATE');
});
