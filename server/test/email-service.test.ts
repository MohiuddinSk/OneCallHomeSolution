import assert from 'node:assert/strict';
import test from 'node:test';
import type { PoolClient } from 'pg';
import type { Database } from '../src/db/pool.js';
import { ApiError } from '../src/errors.js';
import { sendBookingEmail, type EmailType } from '../src/services/email-service.js';

function emailDb() {
  const calls: Array<{ sql: string; values?: readonly unknown[] }> = []; let attempt = 0; let success = false;
  const query = async (sql: string, values?: readonly unknown[]) => {
    calls.push({ sql, values });
    if (sql.includes('join public.services')) return { rows: [{ id: 'booking-1', order_id: 'OC-20260813-0001', customer_name: 'Asha Patil', customer_phone: '+919999999999', customer_email: 'asha@example.com', address: 'Nashik Road', customer_offer: '800.00', customer_notes: 'Morning please', accepted_price: '900.00', counter_price: '850.00', requested_date: '2026-08-20', requested_time: '10:00:00', confirmed_date: '2026-08-21', confirmed_time: '11:00:00', admin_notes: 'No capacity', service_name: 'House Cleaning' }], rowCount: 1 };
    if (sql.includes('booking_alternative_slots')) return { rows: [{ date: '2026-08-22', start_time: '12:00:00', end_time: '13:00:00' }], rowCount: 1 };
    if (sql.startsWith('select id from public.bookings')) return { rows: [{ id: 'booking-1' }], rowCount: 1 };
    if (sql.includes('email_type=$2 and success=true')) return { rows: success ? [{ id: 'sent' }] : [], rowCount: success ? 1 : 0 };
    if (sql.includes('max(attempt_number)')) return { rows: [{ attempt }], rowCount: 1 };
    if (sql.startsWith('insert into public.email_logs')) { attempt += 1; return { rows: [{ id: `email-${attempt}` }], rowCount: 1 }; }
    if (sql.startsWith('update public.email_logs set provider_status=$1')) { if (values?.[0] === 'ACCEPTED') success = true; return { rows: [], rowCount: 1 }; }
    return { rows: [], rowCount: 0 };
  };
  const client = { query, release() {} } as unknown as PoolClient;
  return { db: { query, connect: async () => client, end: async () => {} } as Database, calls };
}
const from = 'team@example.com';

test('logs a successful customer email and prevents a duplicate successful delivery', async () => {
  const { db, calls } = emailDb(); const messages: Array<{ to: string; subject: string; text: string }> = [];
  const provider = { sendMail: async (input: { from: string; to: string; subject: string; text: string }) => { messages.push(input); return { messageId: 'mail-1' }; } };
  assert.deepEqual(await sendBookingEmail(db, 'OC-20260813-0001', 'BOOKING_CONFIRMED', provider, from), { type: 'BOOKING_CONFIRMED', sent: true, alreadySent: false });
  assert.match(messages[0]!.text, /House Cleaning.*2026-08-21.*Rs 900\.00/); assert.equal(messages[0]!.to, 'asha@example.com');
  assert.ok(calls.some(call => call.sql.startsWith('update public.email_logs set provider_status=$1') && call.values?.[0] === 'ACCEPTED'));
  assert.deepEqual(await sendBookingEmail(db, 'OC-20260813-0001', 'BOOKING_CONFIRMED', provider, from), { type: 'BOOKING_CONFIRMED', sent: false, alreadySent: true });
});

test('logs provider, network, malformed response, and missing configuration failures safely', async () => {
  const bad = { sendMail: async () => null as unknown as { messageId: string } }; const network = { sendMail: async () => { throw new Error('socket failed'); } };
  for (const provider of [bad, network]) { const { db, calls } = emailDb(); await assert.rejects(() => sendBookingEmail(db, 'OC-20260813-0001', 'COUNTER_OFFER', provider, from)); assert.ok(calls.some(call => call.sql.startsWith('update public.email_logs set provider_status=$1') && call.values?.[0] === 'FAILED')); }
  const { db } = emailDb(); await assert.rejects(() => sendBookingEmail(db, 'OC-20260813-0001', 'COUNTER_OFFER', undefined, undefined), (error: unknown) => error instanceof ApiError && error.code === 'EMAIL_NOT_CONFIGURED');
});

test('email templates cover new bookings, counter, rejection, and alternative slots', async () => {
  const expected: Array<[EmailType, RegExp, string]> = [['NEW_BOOKING', /Asha Patil[\s\S]*Nashik Road[\s\S]*Morning please/, 'team@example.com'], ['COUNTER_OFFER', /counter offer of Rs 850\.00/, 'asha@example.com'], ['BOOKING_REJECTED', /cannot accept.*No capacity/, 'asha@example.com'], ['ALTERNATIVE_SLOTS', /2026-08-22.*select a slot/, 'asha@example.com']];
  for (const [type, pattern, recipient] of expected) { const { db } = emailDb(); let sent: { to: string; text: string } | undefined; await sendBookingEmail(db, 'OC-20260813-0001', type, { sendMail: async input => { sent = input; return { messageId: 'mail' }; } }, from, 'team@example.com'); assert.equal(sent!.to, recipient); assert.match(sent!.text, pattern); }
});
