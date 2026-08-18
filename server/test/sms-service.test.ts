import assert from 'node:assert/strict';
import test from 'node:test';
import type { PoolClient } from 'pg';
import type { Database } from '../src/db/pool.js';
import { ApiError } from '../src/errors.js';
import { createFast2SmsClient } from '../src/services/fast2sms-service.js';
import { sendBookingSms, type SmsType } from '../src/services/sms-service.js';

test('Quick SMS posts the documented q-route request and accepts a valid provider response', async () => {
  let request: RequestInit | undefined;
  const client = createFast2SmsClient('test-key', async (_url, init) => { request = init; return new Response(JSON.stringify({ return: true, request_id: 'provider-1' }), { status: 200 }); });
  assert.deepEqual(await client.send('+919999999999', 'Booking confirmed'), { providerStatus: 'ACCEPTED', providerMessageId: 'provider-1' });
  assert.equal(request?.method, 'POST'); assert.equal(request?.headers instanceof Headers ? request.headers.get('Authorization') : (request?.headers as Record<string, string>).Authorization, 'test-key');
  assert.deepEqual(JSON.parse(String(request?.body)), { route: 'q', numbers: '9999999999', message: 'Booking confirmed' });
});

test('Quick SMS handles provider, network, malformed-response, and missing-config failures safely', async () => {
  const provider = createFast2SmsClient('test-key', async () => new Response(JSON.stringify({ return: false }), { status: 200 }));
  const network = createFast2SmsClient('test-key', async () => { throw new Error('socket'); });
  const malformed = createFast2SmsClient('test-key', async () => new Response('not json', { status: 200 }));
  const missing = createFast2SmsClient(undefined, async () => new Response());
  for (const [client, code] of [[provider, 'SMS_PROVIDER_FAILURE'], [network, 'SMS_NETWORK_FAILURE'], [malformed, 'SMS_PROVIDER_RESPONSE_INVALID'], [missing, 'SMS_NOT_CONFIGURED']] as const) await assert.rejects(() => client.send('+919999999999', 'test'), (error: unknown) => error instanceof ApiError && error.code === code);
});

function smsDb() {
  const calls: Array<{ sql: string; values?: readonly unknown[] }> = []; let attempt = 0; let success = false;
  const query = async (sql: string, values?: readonly unknown[]) => {
    calls.push({ sql, values });
    if (sql.includes('join public.services')) return { rows: [{ id: 'booking-1', order_id: 'OC-20260813-0001', customer_phone: '+919999999999', accepted_price: '900.00', counter_price: '850.00', confirmed_date: '2026-08-20', confirmed_time: '10:00:00', requested_date: '2026-08-19', requested_time: '09:00:00', admin_notes: 'No capacity', service_name: 'House Cleaning' }], rowCount: 1 };
    if (sql.includes('booking_alternative_slots')) return { rows: [{ date: '2026-08-21', start_time: '11:00:00', end_time: '12:00:00' }], rowCount: 1 };
    if (sql.startsWith('select id from public.bookings')) return { rows: [{ id: 'booking-1' }], rowCount: 1 };
    if (sql.includes('message_type=$2 and success=true')) return { rows: success ? [{ id: 'existing' }] : [], rowCount: success ? 1 : 0 };
    if (sql.includes('max(attempt_number)')) return { rows: [{ attempt }], rowCount: 1 };
    if (sql.startsWith('insert into public.sms_logs')) { attempt += 1; return { rows: [{ id: `log-${attempt}` }], rowCount: 1 }; }
    if (sql.startsWith('update public.sms_logs set provider_status=$1')) { if (values?.[0] === 'ACCEPTED') success = true; return { rows: [], rowCount: 1 }; }
    return { rows: [], rowCount: 0 };
  };
  const client = { query, release() {} } as unknown as PoolClient;
  return { db: { query, connect: async () => client, end: async () => {} } as Database, calls };
}

test('SMS delivery logs success, failure, and a retry without duplicate successful sends', async () => {
  const { db, calls } = smsDb(); const delivered: string[] = [];
  const good = { send: async (_phone: string, message: string) => { delivered.push(message); return { providerStatus: 'ACCEPTED', providerMessageId: 'id-1' }; } };
  const failed = { send: async () => { throw new ApiError(502, 'SMS_NETWORK_FAILURE', 'SMS delivery could not be reached'); } };
  await assert.rejects(() => sendBookingSms(db, 'OC-20260813-0001', 'COUNTER_OFFER', failed), (error: unknown) => error instanceof ApiError && error.code === 'SMS_NETWORK_FAILURE');
  assert.ok(calls.some(call => call.sql.startsWith('update public.sms_logs set provider_status=$1') && call.values?.[0] === 'FAILED'));
  assert.deepEqual(await sendBookingSms(db, 'OC-20260813-0001', 'COUNTER_OFFER', good), { type: 'COUNTER_OFFER', sent: true, alreadySent: false });
  assert.match(delivered[0]!, /counter offer of Rs 850\.00/);
  assert.deepEqual(await sendBookingSms(db, 'OC-20260813-0001', 'COUNTER_OFFER', good), { type: 'COUNTER_OFFER', sent: false, alreadySent: true });
});

test('booking SMS messages include the required confirmation, rejection, and slot information', async () => {
  for (const [type, expected] of ([['CONFIRMATION', /confirmed.*House Cleaning.*2026-08-20.*Rs 900\.00/], ['REJECTION', /cannot accept.*No capacity/], ['ALTERNATIVE_SLOT', /alternative slots.*2026-08-21.*select a slot/], ['REMINDER', /reminder for booking OC-20260813-0001.*House Cleaning.*2026-08-20.*10:00:00.*available for your appointment/]] as Array<[SmsType, RegExp]>)) {
    const { db } = smsDb(); let message = ''; await sendBookingSms(db, 'OC-20260813-0001', type, { send: async (_phone, value) => { message = value; return { providerStatus: 'ACCEPTED', providerMessageId: null }; } }); assert.match(message, expected);
  }
});
