import assert from 'node:assert/strict';
import test from 'node:test';
import { acquireWhatsAppLease, buildWhatsAppTemplatePayload, extractFast2SmsRequestId, fast2SmsDeliveryStatus, formatWhatsAppDate, formatWhatsAppSlot, isWhatsAppPendingStale, normalizeIndianWhatsAppNumber, sendBookingCreatedWhatsApps, sendWhatsApp, setWhatsAppDeliverySchemaReady, updateWhatsAppDeliveryStatus, validateWhatsAppPayload } from '../src/services/whatsapp-service.js';
import type { Database } from '../src/db/pool.js';
import { normalizeIndianMobile } from '@onecall/shared';
import { createFast2SmsClient } from '../src/services/fast2sms-service.js';

const booking = { id: 'b1', order_id: 'OC-20260824-0001', customer_name: 'Asha', customer_phone: '+91 84465-70223', service_name: 'House Cleaning', original_price: '499', customer_offer: '450', counter_price: '475', accepted_price: '480', requested_date: '2026-08-21', requested_time: '09:00', confirmed_date: '2026-08-22', confirmed_time: '12:00' };
const body = (type: Parameters<typeof buildWhatsAppTemplatePayload>[0]) => (buildWhatsAppTemplatePayload(type, booking, '918446570223')!.template.components[0] as { parameters: Array<{ text: string }> }).parameters.map(value => value.text);
const button = (type: Parameters<typeof buildWhatsAppTemplatePayload>[0]) => buildWhatsAppTemplatePayload(type, booking, '918446570223')!.template.components[1];

test('normalizes only valid Indian WhatsApp recipients', () => {
  assert.equal(normalizeIndianWhatsAppNumber('8446570223'), '918446570223');
  assert.equal(normalizeIndianWhatsAppNumber('+91 84465-70223'), '918446570223');
  assert.equal(normalizeIndianWhatsAppNumber('918446570223'), '918446570223');
  assert.equal(normalizeIndianWhatsAppNumber('12345'), null);
});

test('canonicalizes Indian mobile values without stripping a genuine ten-digit 91 prefix', () => {
  for (const [input, expected] of [['9082058175', '9082058175'], ['+919082058175', '9082058175'], ['919082058175', '9082058175'], ['+91 90820 58175', '9082058175'], ['91-90820-58175', '9082058175'], ['9198765432', '9198765432'], ['+91 9198765432', '9198765432'], ['919198765432', '9198765432'], ['918208446526', '8208446526']] as const) assert.equal(normalizeIndianMobile(input), expected);
  for (const input of ['91820844652', '908205817', '91908205817599', 'abc9082058175']) assert.equal(normalizeIndianMobile(input), null);
  assert.equal(normalizeIndianWhatsAppNumber('9198765432'), '919198765432');
  assert.equal(normalizeIndianWhatsAppNumber('8208446526'), '918208446526');
});

test('extracts only supported Fast2SMS request-ID response fields and maps delivery states', () => {
  assert.equal(extractFast2SmsRequestId({ request_id: 'top' }), 'top');
  assert.equal(extractFast2SmsRequestId({ data: { request_id: 'nested' } }), 'nested');
  assert.equal(extractFast2SmsRequestId({ message_id: 'message' }), 'message');
  assert.equal(extractFast2SmsRequestId({}), null);
  assert.equal(fast2SmsDeliveryStatus('accepted'), 'SENT'); assert.equal(fast2SmsDeliveryStatus('delivered'), 'DELIVERED'); assert.equal(fast2SmsDeliveryStatus('read'), 'READ'); assert.equal(fast2SmsDeliveryStatus('failed'), 'FAILED');
});

test('delivery reports are request-ID scoped and never regress delivery state', async () => {
  let status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' = 'SENT';
  const db = { dialect: 'mysql', async query(text: unknown, values?: readonly unknown[]) { if (String(text).includes('select id,status')) return { rows: [{ id: 'log-1', status }], rowCount: 1 }; status = values?.[0] as typeof status; return { rows: [], rowCount: 1 }; }, async connect() { throw new Error('not used'); }, async end() {} } as Database;
  assert.equal(await updateWhatsAppDeliveryStatus(db, 'request-1', 'DELIVERED'), true); assert.equal(status, 'DELIVERED');
  assert.equal(await updateWhatsAppDeliveryStatus(db, 'request-1', 'SENT'), false); assert.equal(status, 'DELIVERED');
  assert.equal(await updateWhatsAppDeliveryStatus(db, 'request-1', 'FAILED'), false); assert.equal(status, 'DELIVERED');
  assert.equal(await updateWhatsAppDeliveryStatus(db, 'request-1', 'READ'), true); assert.equal(status, 'READ');
  const unknown = { ...db, async query() { return { rows: [], rowCount: 0 }; } } as Database;
  assert.equal(await updateWhatsAppDeliveryStatus(unknown, 'unknown', 'DELIVERED'), false);
});

function whatsappDb(bookingId = 'b1') {
  const writes: Array<readonly unknown[] | undefined> = [];
  const query = async (text: unknown, values?: readonly unknown[]) => {
    const statement = String(text);
    if (statement.includes('select b.id,b.order_id,b.customer_name')) return { rows: [{ ...booking, id: bookingId, customer_phone: '9082058175' }], rowCount: 1 };
    if (statement.includes('select id,status,updated_at')) return { rows: [], rowCount: 0 };
    writes.push(values); return { rows: [], rowCount: 1 };
  };
  const client = { dialect: 'mysql' as const, query, async command() {}, release() {} };
  return { db: { dialect: 'mysql' as const, query, async connect() { return client; }, async end() {} } as Database, writes };
}

function leaseRetryDb(codes: string[]) {
  let connects = 0;
  const writes: Array<readonly unknown[] | undefined> = [];
  const query = async (text: unknown, values?: readonly unknown[]) => {
    const statement = String(text);
    if (statement.includes('select b.id,b.order_id,b.customer_name')) return { rows: [{ ...booking, customer_phone: '9082058175' }], rowCount: 1 };
    writes.push(values);
    return { rows: [], rowCount: 1 };
  };
  const db = {
    dialect: 'mysql' as const,
    query,
    async connect() {
      connects += 1;
      return {
        dialect: 'mysql' as const,
        async query(text: unknown, values?: readonly unknown[]) {
          if (String(text).includes('select id,status,updated_at')) {
            const code = codes.shift();
            if (code) throw Object.assign(new Error(code), { code });
            return { rows: [], rowCount: 0 };
          }
          writes.push(values);
          return { rows: [], rowCount: 1 };
        },
        async command() {},
        release() {}
      };
    },
    async end() {}
  } as Database;
  return { db, writes, connects: () => connects };
}

test('mocked Fast2SMS responses store a request ID and reject application-level failures', async () => {
  const success = whatsappDb();
  const sent = await sendWhatsApp(success.db, booking.order_id, 'booking_received_customer', 'send-success', async () => new Response(JSON.stringify({ success: true, request_id: 'request-1' }), { status: 200 }));
  assert.equal(sent.sent, true); assert.ok(success.writes.some(values => values?.includes('request-1')));
  const falseSuccess = whatsappDb();
  const failed = await sendWhatsApp(falseSuccess.db, booking.order_id, 'booking_received_customer', 'send-false', async () => new Response(JSON.stringify({ success: false, error: { code: 'REJECTED', message: 'rejected' } }), { status: 200 }));
  assert.equal(failed.sent, false); assert.ok(falseSuccess.writes.some(values => values?.includes('REJECTED')));
  const badHttp = whatsappDb();
  const httpFailed = await sendWhatsApp(badHttp.db, booking.order_id, 'booking_received_customer', 'send-http', async () => new Response(JSON.stringify({ error: { code: 'BAD_REQUEST', message: 'bad request' } }), { status: 400 }));
  assert.equal(httpFailed.sent, false);
});

test('a missing delivery schema safely skips WhatsApp without affecting business work', async () => {
  setWhatsAppDeliverySchemaReady(false);
  try { const result = await sendWhatsApp(whatsappDb().db, booking.order_id, 'booking_received_customer', 'schema-missing'); assert.equal(result.reason, 'DELIVERY_SCHEMA_NOT_READY'); }
  finally { setWhatsAppDeliverySchemaReady(true); }
});

test('booking-created notification attempts are serialized and isolate a customer failure', async () => {
  const events: string[] = [];
  const results = await sendBookingCreatedWhatsApps(async () => { events.push('customer-start'); await Promise.resolve(); events.push('customer-end'); throw new Error('customer failure'); }, async () => { events.push('admin-start'); return { sent: true }; });
  assert.deepEqual(events, ['customer-start', 'customer-end', 'admin-start']);
  assert.equal((results[0] as { reason?: string }).reason, 'LOGGING_OR_DELIVERY_FAILURE');
  assert.deepEqual(results[1], { sent: true });
});

test('retries only transient MySQL lease conflicts before a single provider request', async () => {
  const fixture = leaseRetryDb(['ER_LOCK_DEADLOCK']);
  let providerCalls = 0;
  const result = await sendWhatsApp(fixture.db, booking.order_id, 'booking_received_customer', 'deadlock-retry', async () => { providerCalls += 1; return new Response('{}', { status: 200 }); });
  assert.equal(result.sent, true);
  assert.equal(fixture.connects(), 2);
  assert.equal(providerCalls, 1);
});

test('retries lock wait timeouts, but not non-transient lease errors, with a maximum of three attempts', async () => {
  const retry = leaseRetryDb(['ER_LOCK_WAIT_TIMEOUT']);
  const acquired = await acquireWhatsAppLease(retry.db, booking, 'new_booking_admin', 'ADMIN', '918208446526', 'new_booking_admin', async () => {});
  assert.ok(acquired.id); assert.equal(retry.connects(), 2);
  const nonTransient = leaseRetryDb(['ER_BAD_FIELD_ERROR']);
  await assert.rejects(() => acquireWhatsAppLease(nonTransient.db, booking, 'new_booking_admin', 'ADMIN', '918208446526', 'new_booking_admin', async () => {}));
  assert.equal(nonTransient.connects(), 1);
  const exhausted = leaseRetryDb(['ER_LOCK_DEADLOCK', 'ER_LOCK_DEADLOCK', 'ER_LOCK_DEADLOCK']);
  const waits: number[] = [];
  await assert.rejects(() => acquireWhatsAppLease(exhausted.db, booking, 'new_booking_admin', 'ADMIN', '918208446526', 'new_booking_admin', async (milliseconds) => { waits.push(milliseconds); }));
  assert.equal(exhausted.connects(), 3); assert.deepEqual(waits, [75, 200]);
});

test('admin notifications use the dedicated recipient and booking-specific lease keys', async () => {
  const first = whatsappDb('booking-a'); const second = whatsappDb('booking-b');
  await sendWhatsApp(first.db, booking.order_id, 'new_booking_admin', 'new_booking_admin', async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
  await sendWhatsApp(second.db, booking.order_id, 'new_booking_admin', 'new_booking_admin', async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
  const insert = (writes: Array<readonly unknown[] | undefined>) => writes.find(values => values?.includes('ADMIN'))!;
  const firstInsert = insert(first.writes); const secondInsert = insert(second.writes);
  assert.ok(firstInsert.includes('918208446526')); assert.equal(firstInsert.includes('918446570223'), false);
  assert.ok(firstInsert.includes('new_booking_admin')); assert.ok(firstInsert.includes('booking:booking-a:new_booking_admin'));
  assert.ok(secondInsert.includes('booking:booking-b:new_booking_admin'));
});

test('an admin log insert failure is isolated from the post-commit business operation', async () => {
  const { db } = whatsappDb('booking-db-failure');
  const unavailableLogDb = { ...db, async connect() { throw Object.assign(new Error('log insert unavailable'), { code: 'ER_LOCK_WAIT_TIMEOUT' }); } } as Database;
  let providerCalled = false;
  const result = await sendWhatsApp(unavailableLogDb, booking.order_id, 'new_booking_admin', 'new_booking_admin', async () => {
    providerCalled = true;
    return new Response('{}', { status: 200 });
  });
  assert.equal(result.reason, 'DATABASE_ERROR');
  assert.equal(providerCalled, false);
});

test('maps all approved template body variables in exact order', () => {
  assert.deepEqual(body('booking_received_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning', '21 Aug 2026', '9:00 AM - 12:00 PM', '499']);
  assert.deepEqual(body('new_booking_admin'), ['OC-20260824-0001', 'Asha', '+91 84465-70223', 'House Cleaning', '21 Aug 2026', '9:00 AM - 12:00 PM', '499']);
  assert.deepEqual(body('booking_confirmed_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning', '22 Aug 2026', '12:00 PM - 3:00 PM', '480']);
  assert.deepEqual(body('customer_counter_offer_admin'), ['OC-20260824-0001', 'Asha', 'House Cleaning', '499', '450']);
  assert.deepEqual(body('admin_counter_offer_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning', '475']);
  assert.deepEqual(body('booking_completed_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning']);
});

test('uses order ID only for customer CTA and no component for static admin CTA', () => {
  for (const type of ['booking_received_customer', 'booking_confirmed_customer', 'admin_counter_offer_customer', 'booking_completed_customer'] as const) { const payload = buildWhatsAppTemplatePayload(type, booking, '918446570223')!; assert.deepEqual(button(type), { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'payload', payload: 'OC-20260824-0001' }] }); assert.equal(JSON.stringify(button(type)).includes('text'), false); assert.equal(validateWhatsAppPayload(type, payload), null); }
  for (const type of ['new_booking_admin', 'customer_counter_offer_admin'] as const) assert.equal(buildWhatsAppTemplatePayload(type, booking, '918446570223')!.template.components.length, 1);
});

test('formats dates and fixed appointment slots without adding a rupee symbol', () => {
  assert.equal(formatWhatsAppDate('2026-08-21'), '21 Aug 2026');
  assert.equal(formatWhatsAppSlot('09:00'), '9:00 AM - 12:00 PM'); assert.equal(formatWhatsAppSlot('12:00'), '12:00 PM - 3:00 PM'); assert.equal(formatWhatsAppSlot('15:00'), '3:00 PM - 6:00 PM'); assert.equal(formatWhatsAppSlot('18:00'), '6:00 PM - 9:00 PM');
  assert.equal(body('booking_received_customer').at(-1), '499');
});

test('treats only expired PENDING leases as reclaimable', () => {
  const now = Date.parse('2026-08-24T12:00:00.000Z');
  assert.equal(isWhatsAppPendingStale('2026-08-24T11:54:59.999Z', now), true);
  assert.equal(isWhatsAppPendingStale('2026-08-24T11:55:01.000Z', now), false);
  assert.equal(isWhatsAppPendingStale('invalid', now), false);
});

test('retired QuickSMS compatibility shim cannot call a provider', async () => {
  let called = false; const client = createFast2SmsClient('test-key', async () => { called = true; return new Response(); });
  await assert.rejects(() => client.send('8446570223', 'test')); assert.equal(called, false);
});
