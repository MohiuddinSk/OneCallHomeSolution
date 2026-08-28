import { randomUUID } from 'node:crypto';
import type { Database } from '../db/pool.js';
import { sql, withTransaction } from '../db/pool.js';
import { env } from '../config/env.js';
import { normalizeIndianWhatsAppNumber } from '../config/business.js';

export type WhatsAppMessageType = 'booking_received_customer' | 'new_booking_admin' | 'booking_confirmed_customer' | 'customer_counter_offer_admin' | 'admin_counter_offer_customer' | 'booking_completed_customer';
type Recipient = 'CUSTOMER' | 'ADMIN';
type Booking = { id: string; order_id: string; customer_name: string; customer_phone: string; service_name: string; original_price: string | null; customer_offer: string | null; counter_price: string | null; accepted_price: string | null; requested_date: string; requested_time: string; confirmed_date: string | null; confirmed_time: string | null };
type FetchLike = typeof fetch;
let disabledNoticeLogged = false;
let responseDiagnosticLogged = false;
let deliverySchemaReady = env.NODE_ENV !== 'production' || env.DB_DIALECT !== 'mysql';

export function setWhatsAppDeliverySchemaReady(ready: boolean) { deliverySchemaReady = ready; }

export type WhatsAppDeliveryStatus = 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';

export { normalizeIndianWhatsAppNumber } from '../config/business.js';

export function formatWhatsAppDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.valueOf()) ? null : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(date);
}

export function formatWhatsAppSlot(value: string) {
  const hour = Number(/^\d{2}/.exec(value)?.[0]);
  return ({ 9: '9:00 AM - 12:00 PM', 12: '12:00 PM - 3:00 PM', 15: '3:00 PM - 6:00 PM', 18: '6:00 PM - 9:00 PM' } as Record<number, string>)[hour] ?? null;
}
export function isWhatsAppPendingStale(updatedAt: string, now = Date.now()) {
  const timestamp = Date.parse(updatedAt);
  return Number.isFinite(timestamp) && timestamp <= now - env.WHATSAPP_PENDING_STALE_MINUTES * 60_000;
}

const templates: Record<WhatsAppMessageType, () => string> = {
  booking_received_customer: () => env.WHATSAPP_TEMPLATE_BOOKING_RECEIVED,
  new_booking_admin: () => env.WHATSAPP_TEMPLATE_NEW_BOOKING_ADMIN,
  booking_confirmed_customer: () => env.WHATSAPP_TEMPLATE_BOOKING_CONFIRMED,
  customer_counter_offer_admin: () => env.WHATSAPP_TEMPLATE_CUSTOMER_OFFER_ADMIN,
  admin_counter_offer_customer: () => env.WHATSAPP_TEMPLATE_ADMIN_COUNTER_OFFER,
  booking_completed_customer: () => env.WHATSAPP_TEMPLATE_BOOKING_COMPLETED
};
const customerMessage = (type: WhatsAppMessageType) => type !== 'new_booking_admin' && type !== 'customer_counter_offer_admin';
const text = (values: Array<string>) => values.map(value => ({ type: 'text', text: String(value) }));
const dynamicUrlPayload = (value: string) => ({ type: 'payload', payload: value });
const bodyCounts: Record<WhatsAppMessageType, number> = { booking_received_customer: 6, new_booking_admin: 7, booking_confirmed_customer: 6, customer_counter_offer_admin: 5, admin_counter_offer_customer: 4, booking_completed_customer: 3 };

export function buildWhatsAppTemplatePayload(type: WhatsAppMessageType, booking: Booking, recipientPhone: string) {
  const requestedDate = formatWhatsAppDate(booking.requested_date); const requestedTime = formatWhatsAppSlot(booking.requested_time);
  const confirmedDate = booking.confirmed_date ? formatWhatsAppDate(booking.confirmed_date) : null; const confirmedTime = booking.confirmed_time ? formatWhatsAppSlot(booking.confirmed_time) : null;
  const required = (...values: Array<string | null>) => values.every((value): value is string => value !== null);
  let values: string[] | null = null;
  if (type === 'booking_received_customer' && required(requestedDate, requestedTime, booking.original_price)) values = [booking.customer_name, booking.order_id, booking.service_name, requestedDate!, requestedTime!, booking.original_price!];
  if (type === 'new_booking_admin' && required(requestedDate, requestedTime, booking.original_price)) values = [booking.order_id, booking.customer_name, booking.customer_phone, booking.service_name, requestedDate!, requestedTime!, booking.original_price!];
  if (type === 'booking_confirmed_customer' && required(confirmedDate, confirmedTime, booking.accepted_price)) values = [booking.customer_name, booking.order_id, booking.service_name, confirmedDate!, confirmedTime!, booking.accepted_price!];
  if (type === 'customer_counter_offer_admin' && required(booking.original_price, booking.customer_offer)) values = [booking.order_id, booking.customer_name, booking.service_name, booking.original_price!, booking.customer_offer!];
  if (type === 'admin_counter_offer_customer' && booking.counter_price !== null) values = [booking.customer_name, booking.order_id, booking.service_name, booking.counter_price];
  if (type === 'booking_completed_customer') values = [booking.customer_name, booking.order_id, booking.service_name];
  if (!values) return null;
  const components: Array<Record<string, unknown>> = [{ type: 'body', parameters: text(values) }];
  if (customerMessage(type)) components.push({ type: 'button', sub_type: 'url', index: '0', parameters: [dynamicUrlPayload(booking.order_id)] });
  return { messaging_product: 'whatsapp', recipient_type: 'individual', to: recipientPhone, type: 'template', template: { name: templates[type](), language: { code: env.WHATSAPP_TEMPLATE_LANGUAGE ?? '' }, components } };
}

export function validateWhatsAppPayload(type: WhatsAppMessageType, payload: NonNullable<ReturnType<typeof buildWhatsAppTemplatePayload>>) {
  const body = payload.template.components.find(component => component.type === 'body'); const parameters = Array.isArray(body?.parameters) ? body.parameters as Array<Record<string, unknown>> : [];
  if (parameters.length !== bodyCounts[type] || parameters.some(parameter => parameter.type !== 'text' || typeof parameter.text !== 'string' || !parameter.text)) return 'INVALID_BODY_PARAMETERS';
  const button = payload.template.components.find(component => component.type === 'button');
  if (!customerMessage(type)) return button ? 'UNEXPECTED_STATIC_BUTTON' : null;
  const buttonParameters = Array.isArray(button?.parameters) ? button.parameters as Array<Record<string, unknown>> : [];
  if (!button || button.sub_type !== 'url' || button.index !== '0' || buttonParameters.length !== 1) return 'INVALID_DYNAMIC_BUTTON';
  const parameter = buttonParameters[0]; return parameter?.type === 'payload' && typeof parameter.payload === 'string' && parameter.payload.length > 0 ? null : 'INVALID_DYNAMIC_BUTTON_PARAMETER';
}

async function bookingForWhatsApp(db: Database, orderId: string) {
  const result = await db.query<Booking>(sql(`select b.id,b.order_id,b.customer_name,b.customer_phone,b.original_price::text,b.customer_offer::text,b.counter_price::text,b.accepted_price::text,b.requested_date::text,b.requested_time::text,b.confirmed_date::text,b.confirmed_time::text,s.name service_name from public.bookings b join public.services s on s.id=b.service_id where b.order_id=$1`, `select b.id,b.order_id,b.customer_name,b.customer_phone,CAST(b.original_price AS CHAR) original_price,CAST(b.customer_offer AS CHAR) customer_offer,CAST(b.counter_price AS CHAR) counter_price,CAST(b.accepted_price AS CHAR) accepted_price,CAST(b.requested_date AS CHAR) requested_date,CAST(b.requested_time AS CHAR) requested_time,CAST(b.confirmed_date AS CHAR) confirmed_date,CAST(b.confirmed_time AS CHAR) confirmed_time,s.name service_name from bookings b join services s on s.id=b.service_id where b.order_id=?`), [orderId]);
  return result.rows[0] ?? null;
}
function providerError(body: unknown) { const error = body && typeof body === 'object' && 'error' in body ? body.error : body; return error && typeof error === 'object' ? { code: String(('code' in error && error.code) ?? 'PROVIDER_FAILURE').slice(0, 100), message: String(('message' in error && error.message) ?? 'WhatsApp provider rejected the request').replace(/(?:api[_ -]?key|authorization)\s*[:=]\s*\S+/ig, '[REDACTED]').slice(0, 500) } : { code: 'PROVIDER_FAILURE', message: 'WhatsApp provider rejected the request' }; }
function record(value: unknown): Record<string, unknown> | null { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null; }
function identifier(value: unknown): string | null { return typeof value === 'string' && value.length > 0 && value.length <= 255 ? value : null; }
export function extractFast2SmsRequestId(body: unknown): string | null {
  const top = record(body); if (!top) return null;
  const data = record(top.data);
  return identifier(top.request_id) ?? identifier(data?.request_id) ?? identifier(top.message_id) ?? identifier(data?.message_id) ?? null;
}
function providerMessageId(body: unknown) { const messages = record(body)?.messages; if (!Array.isArray(messages)) return null; return identifier(record(messages[0])?.id); }
function providerSuccess(body: unknown): boolean | null { const value = record(body)?.success; return typeof value === 'boolean' ? value : null; }
export function fast2SmsDeliveryStatus(value: unknown): WhatsAppDeliveryStatus | null {
  switch (typeof value === 'string' ? value.toLowerCase() : '') { case 'accepted': case 'sent': return 'SENT'; case 'delivered': return 'DELIVERED'; case 'read': return 'READ'; case 'failed': return 'FAILED'; default: return null; }
}
export async function updateWhatsAppDeliveryStatus(db: Database, requestId: string, nextStatus: WhatsAppDeliveryStatus, failure?: { code: string; message: string }) {
  if (!deliverySchemaReady) return false;
  const found = await db.query<{ id: string; status: WhatsAppDeliveryStatus | 'PENDING' }>(sql('select id,status from public.whatsapp_logs where provider_request_id=$1 for update', 'select id,status from whatsapp_logs where provider_request_id=? for update'), [requestId]);
  const current = found.rows[0];
  if (!current || current.status === 'READ' || current.status === 'FAILED' || (current.status === 'DELIVERED' && nextStatus !== 'READ') || (current.status === 'SENT' && nextStatus === 'SENT')) return false;
  await db.query(sql("update public.whatsapp_logs set status=$1,error_code=$2,error_message=$3 where id=$4", 'update whatsapp_logs set status=?,error_code=?,error_message=? where id=?'), [nextStatus, failure?.code ?? null, failure?.message ?? null, current.id]);
  return true;
}

type LeaseResult = { id: string; reason: 'acquired' } | { id: null; reason: 'already_sent' | 'fresh_pending' };
async function reserve(db: Database, booking: Booking, type: WhatsAppMessageType, recipient: Recipient, phone: string, eventKey: string): Promise<LeaseResult> {
  const dedupe = `booking:${booking.id}:${eventKey}`;
  return withTransaction(db, async client => {
    // The locked row serializes concurrent claims. A process crash can leave
    // PENDING behind, so only rows older than the configured lease are reclaimed.
    const existing = await client.query<{ id: string; status: string; updated_at: string }>(sql('select id,status,updated_at::text from public.whatsapp_logs where dedupe_key=$1 for update', 'select id,status,CAST(updated_at AS CHAR) updated_at from whatsapp_logs where dedupe_key=? for update'), [dedupe]);
    const previous = existing.rows[0];
    if (previous && previous.status !== 'PENDING') return { id: null, reason: 'already_sent' };
    if (previous?.status === 'PENDING') {
      if (!isWhatsAppPendingStale(previous.updated_at)) return { id: null, reason: 'fresh_pending' };
    }
    const id = previous?.id ?? randomUUID();
    if (previous) await client.query(sql("update public.whatsapp_logs set status='PENDING',attempt_count=attempt_count+1,error_code=null,error_message=null,updated_at=now() where id=$1", "update whatsapp_logs set status='PENDING',attempt_count=attempt_count+1,error_code=null,error_message=null,updated_at=UTC_TIMESTAMP(3) where id=?"), [id]);
    else await client.query(sql('insert into public.whatsapp_logs (id,booking_id,recipient_type,recipient_phone,message_type,template_name,event_key,dedupe_key,status,attempt_count) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', 'insert into whatsapp_logs (id,booking_id,recipient_type,recipient_phone,message_type,template_name,event_key,dedupe_key,status,attempt_count) values (?,?,?,?,?,?,?,?,?,?)'), [id, booking.id, recipient, phone, type, templates[type](), eventKey, dedupe, 'PENDING', 1]);
    return { id, reason: 'acquired' };
  });
}

function safeDatabaseCode(error: unknown) { const code = (error as { code?: unknown })?.code; return typeof code === 'string' && /^[A-Z0-9_]+$/.test(code) ? code : 'UNKNOWN'; }
const transientLeaseCodes = new Set(['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT']);
const leaseRetryDelays = [0, 75, 200] as const;

const waitForLeaseRetry = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

export async function acquireWhatsAppLease(db: Database, booking: Booking, type: WhatsAppMessageType, recipient: Recipient, phone: string, eventKey: string, wait: (milliseconds: number) => Promise<void> = waitForLeaseRetry): Promise<LeaseResult> {
  let lastError: unknown;
  for (let index = 0; index < leaseRetryDelays.length; index += 1) {
    const attempt = index + 1;
    try {
      const lease = await reserve(db, booking, type, recipient, phone, eventKey);
      if (lease.id && attempt > 1) console.info('WhatsApp lease acquired after retry', { messageType: type, attempt });
      return lease;
    } catch (error) {
      lastError = error;
      const code = safeDatabaseCode(error);
      const transient = db.dialect === 'mysql' && transientLeaseCodes.has(code);
      if (!transient) throw error;
      console.warn('WhatsApp lease transient DB conflict', { messageType: type, code, attempt });
      if (attempt === leaseRetryDelays.length) {
        console.error('WhatsApp lease failed after retries', { messageType: type, code });
        throw error;
      }
      await wait(leaseRetryDelays[index + 1]!);
    }
  }
  throw lastError;
}

export async function sendWhatsApp(db: Database, orderId: string, type: WhatsAppMessageType, eventKey: string, fetchImpl: FetchLike = fetch) {
  const adminNotification = type === 'new_booking_admin';
  if (adminNotification) console.info('WhatsApp admin notification start: new_booking_admin');
  // Explicit opt-in: disabled notifications are neither sent nor logged as failures.
  if (env.WHATSAPP_ENABLED !== 'true') {
    if (!disabledNoticeLogged) { console.info('WhatsApp notification skipped: disabled'); disabledNoticeLogged = true; }
    if (adminNotification) console.info('WhatsApp admin lease skipped: disabled');
    return { type, sent: false, skipped: true, reason: 'DISABLED' };
  }
  if (!deliverySchemaReady) { console.info('WhatsApp notification skipped: delivery schema not ready'); if (adminNotification) console.info('WhatsApp admin lease skipped: delivery_schema_not_ready'); return { type, sent: false, skipped: true, reason: 'DELIVERY_SCHEMA_NOT_READY' }; }
  const booking = await bookingForWhatsApp(db, orderId); if (!booking) return { type, sent: false, skipped: true, reason: 'BOOKING_NOT_FOUND' };
  const recipient: Recipient = customerMessage(type) ? 'CUSTOMER' : 'ADMIN';
  const phone = normalizeIndianWhatsAppNumber(recipient === 'CUSTOMER' ? booking.customer_phone : env.WHATSAPP_ADMIN_NUMBER ?? '');
  if (adminNotification) { console.info(`WhatsApp admin recipient configured: ${Boolean(env.WHATSAPP_ADMIN_NUMBER)}`); console.info(`WhatsApp admin recipient valid: ${Boolean(phone)}`); }
  const payload = phone ? buildWhatsAppTemplatePayload(type, booking, phone) : null;
  if (!phone || !payload || !env.FAST2SMS_API_KEY || !env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID || !env.WHATSAPP_TEMPLATE_LANGUAGE) { console.error('WhatsApp notification skipped', { type, reason: !phone ? 'INVALID_RECIPIENT' : !payload ? 'INVALID_TEMPLATE_DATA' : 'NOT_CONFIGURED' }); if (adminNotification) console.info(`WhatsApp admin lease skipped: ${!phone ? 'invalid_recipient' : 'configuration_missing'}`); return { type, sent: false, skipped: true, reason: 'NOT_CONFIGURED_OR_INVALID' }; }
  const payloadValidation = validateWhatsAppPayload(type, payload); if (payloadValidation) { console.error('WhatsApp payload validation failed:', { templateName: templates[type](), reason: payloadValidation }); return { type, sent: false, skipped: true, reason: 'PAYLOAD_VALIDATION_FAILED' }; }
  if (adminNotification) console.info('WhatsApp admin lease attempt: new_booking_admin');
  let lease: LeaseResult;
  try { lease = await acquireWhatsAppLease(db, booking, type, recipient, phone, eventKey); }
  catch (error) { if (adminNotification) console.error('WhatsApp admin log insert failed', { code: safeDatabaseCode(error) }); return { type, sent: false, skipped: false, reason: 'DATABASE_ERROR' }; }
  if (!lease.id) { if (adminNotification) console.info(`WhatsApp admin lease skipped: ${lease.reason}`); return { type, sent: false, skipped: true, reason: 'DUPLICATE' }; }
  if (adminNotification) console.info('WhatsApp admin lease acquired: true');
  const logId = lease.id;
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    if (adminNotification) console.info('WhatsApp admin provider send starting');
    const response = await fetchImpl(`https://www.fast2sms.com/dev/whatsapp/${env.FAST2SMS_WHATSAPP_API_VERSION}/${env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID}/messages`, { method: 'POST', headers: { Authorization: env.FAST2SMS_API_KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
    let body: unknown = null; try { body = await response.json(); } catch { /* provider body is optional */ }
    const requestId = extractFast2SmsRequestId(body); const success = providerSuccess(body);
    const topLevelKeys = record(body) ? Object.keys(record(body)!).sort().slice(0, 20) : [];
    if (env.NODE_ENV !== 'test' && !responseDiagnosticLogged) { console.info('Fast2SMS WhatsApp response:', { httpStatus: response.status, responseSuccess: success ?? 'unknown', requestIdPresent: Boolean(requestId), topLevelKeys }); responseDiagnosticLogged = true; }
    if (adminNotification) console.info('WhatsApp admin provider response:', { httpStatus: response.status, requestIdPresent: Boolean(requestId) });
    if (!response.ok || success === false) { const failure = providerError(body); await db.query(sql("update public.whatsapp_logs set status='FAILED',http_status=$1,error_code=$2,error_message=$3 where id=$4", "update whatsapp_logs set status='FAILED',http_status=?,error_code=?,error_message=? where id=?"), [response.status, failure.code, failure.message, logId]); return { type, sent: false, skipped: false, reason: failure.code }; }
    await db.query(sql("update public.whatsapp_logs set status='SENT',http_status=$1,provider_request_id=$2,provider_message_id=$3,error_code=null,error_message=null where id=$4", "update whatsapp_logs set status='SENT',http_status=?,provider_request_id=?,provider_message_id=?,error_code=null,error_message=null where id=?"), [response.status, requestId, providerMessageId(body), logId]); return { type, sent: true, skipped: false };
  } catch (error) { const code = error instanceof DOMException && error.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_FAILURE'; await db.query(sql("update public.whatsapp_logs set status='FAILED',error_code=$1,error_message=$2 where id=$3", "update whatsapp_logs set status='FAILED',error_code=?,error_message=? where id=?"), [code, 'WhatsApp delivery could not be reached', logId]); return { type, sent: false, skipped: false, reason: code };
  } finally { clearTimeout(timer); }
}
export const sendBookingReceivedCustomer = (db: Database, orderId: string) => sendWhatsApp(db, orderId, 'booking_received_customer', 'booking_received_customer');
export const sendNewBookingAdmin = (db: Database, orderId: string) => sendWhatsApp(db, orderId, 'new_booking_admin', 'new_booking_admin');
export const sendBookingConfirmed = (db: Database, orderId: string) => sendWhatsApp(db, orderId, 'booking_confirmed_customer', 'booking_confirmed_customer');
export const sendCustomerOfferAdmin = (db: Database, orderId: string, negotiationId: string) => sendWhatsApp(db, orderId, 'customer_counter_offer_admin', `customer_offer:${negotiationId}`);
export const sendAdminCounterOffer = (db: Database, orderId: string, negotiationId: string) => sendWhatsApp(db, orderId, 'admin_counter_offer_customer', `admin_offer:${negotiationId}`);
export const sendBookingCompleted = (db: Database, orderId: string) => sendWhatsApp(db, orderId, 'booking_completed_customer', 'booking_completed_customer');
export async function trySendWhatsApp(send: () => Promise<unknown>) {
  try { return await send(); } catch { return { sent: false, skipped: false, reason: 'LOGGING_OR_DELIVERY_FAILURE' }; }
}

export async function sendBookingCreatedWhatsApps(customer: () => Promise<unknown>, admin: () => Promise<unknown>) {
  const customerResult = await trySendWhatsApp(customer);
  const adminResult = await trySendWhatsApp(admin);
  return [customerResult, adminResult] as const;
}
