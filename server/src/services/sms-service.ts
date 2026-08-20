import type { Database } from '../db/pool.js';
import { sql, withTransaction } from '../db/pool.js';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../errors.js';
import { createFast2SmsClient } from './fast2sms-service.js';

export const smsTypes = ['CONFIRMATION', 'COUNTER_OFFER', 'REJECTION', 'ALTERNATIVE_SLOT', 'REMINDER'] as const;
export type SmsType = typeof smsTypes[number];
type BookingSms = { id: string; order_id: string; customer_phone: string; service_name: string; accepted_price: string | null; counter_price: string | null; confirmed_date: string | null; confirmed_time: string | null; requested_date: string; requested_time: string; admin_notes: string | null };

const client = createFast2SmsClient(env.FAST2SMS_API_KEY);
const safeError = (error: unknown) => error instanceof ApiError ? error.message.slice(0, 500) : 'SMS delivery failed';
const price = (value: string | null) => value === null ? 'to be confirmed' : `Rs ${value}`;

async function bookingForSms(db: Database, orderId: string): Promise<BookingSms & { slots: Array<{ date: string; start_time: string; end_time: string }> }> {
  const booking = await db.query<BookingSms>(sql(`select b.id,b.order_id,b.customer_phone,b.accepted_price::text,b.counter_price::text,b.confirmed_date::text,b.confirmed_time::text,b.requested_date::text,b.requested_time::text,b.admin_notes,s.name service_name from public.bookings b join public.services s on s.id=b.service_id where b.order_id=$1`, `select b.id,b.order_id,b.customer_phone,CAST(b.accepted_price AS CHAR) accepted_price,CAST(b.counter_price AS CHAR) counter_price,CAST(b.confirmed_date AS CHAR) confirmed_date,CAST(b.confirmed_time AS CHAR) confirmed_time,CAST(b.requested_date AS CHAR) requested_date,CAST(b.requested_time AS CHAR) requested_time,b.admin_notes,s.name service_name from bookings b join services s on s.id=b.service_id where b.order_id=?`), [orderId]);
  if (!booking.rows[0]) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  const slots = await db.query<{ date: string; start_time: string; end_time: string }>(sql('select date::text,start_time::text,end_time::text from public.booking_alternative_slots where booking_id=$1 and status=$2 order by date,start_time', 'select CAST(date AS CHAR) date,CAST(start_time AS CHAR) start_time,CAST(end_time AS CHAR) end_time from booking_alternative_slots where booking_id=? and status=? order by date,start_time'), [booking.rows[0].id, 'PROPOSED']);
  return { ...booking.rows[0], slots: slots.rows };
}

function message(type: SmsType, booking: Awaited<ReturnType<typeof bookingForSms>>) {
  if (type === 'CONFIRMATION') return `One Call Home Solution: booking ${booking.order_id} is confirmed for ${booking.service_name} on ${booking.confirmed_date} at ${booking.confirmed_time}. Price: ${price(booking.accepted_price)}.`;
  if (type === 'COUNTER_OFFER') return `One Call Home Solution: order ${booking.order_id} has a counter offer of ${price(booking.counter_price)}. Please open the website and track your booking with your order ID and phone number to respond.`;
  if (type === 'REJECTION') return `One Call Home Solution: we cannot accept order ${booking.order_id} at this time.${booking.admin_notes ? ` Reason: ${booking.admin_notes}` : ''}`;
  if (type === 'REMINDER') {
    const date = booking.confirmed_date ?? booking.requested_date;
    const time = booking.confirmed_time ?? booking.requested_time;
    return `One Call Home Solution: reminder for booking ${booking.order_id}. ${booking.service_name} is scheduled on ${date} at ${time}. Please be available for your appointment.`;
  }
  const options = booking.slots.map(slot => `${slot.date} ${slot.start_time}-${slot.end_time}`).join(', ');
  return `One Call Home Solution: alternative slots for order ${booking.order_id}: ${options || 'please contact us'}. Open the website and track your booking with your order ID and phone number to select a slot.`;
}

async function reserveAttempt(db: Database, bookingId: string, phone: string, type: SmsType) {
  return withTransaction(db, async transaction => {
    await transaction.query(sql('select id from public.bookings where id=$1 for update', 'select id from bookings where id=? for update'), [bookingId]);
    const sent = await transaction.query(sql('select id from public.sms_logs where booking_id=$1 and message_type=$2 and success=true limit 1', 'select id from sms_logs where booking_id=? and message_type=? and success=true limit 1'), [bookingId, type]);
    if (sent.rows[0]) return null;
    const previous = await transaction.query<{ attempt: number }>(sql('select coalesce(max(attempt_number),0)::int attempt from public.sms_logs where booking_id=$1 and message_type=$2', 'select coalesce(max(attempt_number),0) attempt from sms_logs where booking_id=? and message_type=?'), [bookingId, type]);
    const attempt = (previous.rows[0]?.attempt ?? 0) + 1;
    const id = randomUUID();
    await transaction.query(sql('insert into public.sms_logs (id, booking_id,phone,message_type,provider_status,success,attempt_number) values ($1,$2,$3,$4,$5,false,$6)', 'insert into sms_logs (id, booking_id,phone,message_type,provider_status,success,attempt_number) values (?,?,?,?,?,false,?)'), [id, bookingId, phone, type, 'PENDING', attempt]);
    return id;
  });
}

export async function sendBookingSms(db: Database, orderId: string, type: SmsType, smsClient = client) {
  const booking = await bookingForSms(db, orderId);
  const logId = await reserveAttempt(db, booking.id, booking.customer_phone, type);
  if (!logId) return { type, sent: false, alreadySent: true };
  try {
    const result = await smsClient.send(booking.customer_phone, message(type, booking));
    await db.query(sql('update public.sms_logs set provider_status=$1,provider_message_id=$2,success=true,error_message=null where id=$3', 'update sms_logs set provider_status=?,provider_message_id=?,success=true,error_message=null where id=?'), [result.providerStatus, result.providerMessageId, logId]);
    return { type, sent: true, alreadySent: false };
  } catch (error) {
    await db.query(sql('update public.sms_logs set provider_status=$1,error_message=$2,success=false where id=$3', 'update sms_logs set provider_status=?,error_message=?,success=false where id=?'), ['FAILED', safeError(error), logId]);
    throw error instanceof ApiError ? error : new ApiError(502, 'SMS_DELIVERY_FAILED', 'SMS delivery failed');
  }
}

export async function trySendBookingSms(db: Database, orderId: string, type: SmsType) {
  try { return await sendBookingSms(db, orderId, type); } catch (error) { return { type, sent: false, alreadySent: false, error: error instanceof ApiError ? error.code : 'SMS_DELIVERY_FAILED' }; }
}
