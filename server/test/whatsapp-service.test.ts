import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWhatsAppTemplatePayload, formatWhatsAppDate, formatWhatsAppSlot, isWhatsAppPendingStale, normalizeIndianWhatsAppNumber } from '../src/services/whatsapp-service.js';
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

test('maps all approved template body variables in exact order', () => {
  assert.deepEqual(body('booking_received_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning', '21 Aug 2026', '9:00 AM - 12:00 PM', '499']);
  assert.deepEqual(body('new_booking_admin'), ['OC-20260824-0001', 'Asha', '+91 84465-70223', 'House Cleaning', '21 Aug 2026', '9:00 AM - 12:00 PM', '499']);
  assert.deepEqual(body('booking_confirmed_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning', '22 Aug 2026', '12:00 PM - 3:00 PM', '480']);
  assert.deepEqual(body('customer_counter_offer_admin'), ['OC-20260824-0001', 'Asha', 'House Cleaning', '499', '450']);
  assert.deepEqual(body('admin_counter_offer_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning', '475']);
  assert.deepEqual(body('booking_completed_customer'), ['Asha', 'OC-20260824-0001', 'House Cleaning']);
});

test('uses order ID only for customer CTA and no component for static admin CTA', () => {
  for (const type of ['booking_received_customer', 'booking_confirmed_customer', 'admin_counter_offer_customer', 'booking_completed_customer'] as const) assert.deepEqual(button(type), { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'OC-20260824-0001' }] });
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
