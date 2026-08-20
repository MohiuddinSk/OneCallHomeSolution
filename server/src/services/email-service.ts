import nodemailer from 'nodemailer';
import type { Database } from '../db/pool.js';
import { sql, withTransaction } from '../db/pool.js';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../errors.js';

export const emailTypes = ['NEW_BOOKING', 'BOOKING_CONFIRMED', 'COUNTER_OFFER', 'BOOKING_REJECTED', 'ALTERNATIVE_SLOTS'] as const;
export type EmailType = typeof emailTypes[number];
type EmailTransport = { sendMail(input: { from: string; to: string; subject: string; text: string }): Promise<{ messageId?: string }> };
type BookingEmail = { id: string; order_id: string; customer_name: string; customer_phone: string; customer_email: string | null; address: string; customer_offer: string | null; customer_notes: string | null; accepted_price: string | null; counter_price: string | null; requested_date: string; requested_time: string; confirmed_date: string | null; confirmed_time: string | null; admin_notes: string | null; service_name: string };

function configuredTransport(): EmailTransport | undefined {
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM) return undefined;
  return nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }, connectionTimeout: 10_000, socketTimeout: 10_000 });
}
const transport = configuredTransport();
const price = (value: string | null) => value === null ? 'to be confirmed' : `Rs ${value}`;

async function bookingForEmail(db: Database, orderId: string): Promise<BookingEmail & { slots: Array<{ date: string; start_time: string; end_time: string }> }> {
  const booking = await db.query<BookingEmail>(sql(`select b.id,b.order_id,b.customer_name,b.customer_phone,b.customer_email,b.address,b.customer_offer::text,b.customer_notes,b.accepted_price::text,b.counter_price::text,b.requested_date::text,b.requested_time::text,b.confirmed_date::text,b.confirmed_time::text,b.admin_notes,s.name service_name from public.bookings b join public.services s on s.id=b.service_id where b.order_id=$1`, `select b.id,b.order_id,b.customer_name,b.customer_phone,b.customer_email,b.address,CAST(b.customer_offer AS CHAR) customer_offer,b.customer_notes,CAST(b.accepted_price AS CHAR) accepted_price,CAST(b.counter_price AS CHAR) counter_price,CAST(b.requested_date AS CHAR) requested_date,CAST(b.requested_time AS CHAR) requested_time,CAST(b.confirmed_date AS CHAR) confirmed_date,CAST(b.confirmed_time AS CHAR) confirmed_time,b.admin_notes,s.name service_name from bookings b join services s on s.id=b.service_id where b.order_id=?`), [orderId]);
  if (!booking.rows[0]) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  const slots = await db.query<{ date: string; start_time: string; end_time: string }>(sql('select date::text,start_time::text,end_time::text from public.booking_alternative_slots where booking_id=$1 and status=$2 order by date,start_time', 'select CAST(date AS CHAR) date,CAST(start_time AS CHAR) start_time,CAST(end_time AS CHAR) end_time from booking_alternative_slots where booking_id=? and status=? order by date,start_time'), [booking.rows[0].id, 'PROPOSED']);
  return { ...booking.rows[0], slots: slots.rows };
}

function emailContent(type: EmailType, booking: Awaited<ReturnType<typeof bookingForEmail>>, businessEmail: string | undefined) {
  const customerEmail = booking.customer_email ?? '';
  if (type === 'NEW_BOOKING') { if (!businessEmail) throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email delivery is not configured'); return { to: businessEmail, subject: `New booking ${booking.order_id}`, text: `New booking request\nOrder: ${booking.order_id}\nCustomer: ${booking.customer_name}\nPhone: ${booking.customer_phone}\nEmail: ${booking.customer_email}\nAddress: ${booking.address}\nService: ${booking.service_name}\nRequested: ${booking.requested_date} ${booking.requested_time}\nOffer: ${price(booking.customer_offer)}\nNotes: ${booking.customer_notes ?? '—'}` }; }
  if (type === 'BOOKING_CONFIRMED') return { to: customerEmail, subject: `Booking confirmed: ${booking.order_id}`, text: `One Call Home Solution\nYour ${booking.service_name} booking (${booking.order_id}) is confirmed for ${booking.confirmed_date} at ${booking.confirmed_time}. Accepted price: ${price(booking.accepted_price)}.` };
  if (type === 'COUNTER_OFFER') return { to: customerEmail, subject: `Counter offer for ${booking.order_id}`, text: `One Call Home Solution\nOrder ${booking.order_id} has a counter offer of ${price(booking.counter_price)}. Please track your booking on the website using your order ID and phone number to respond.` };
  if (type === 'BOOKING_REJECTED') return { to: customerEmail, subject: `Booking update: ${booking.order_id}`, text: `One Call Home Solution\nWe cannot accept order ${booking.order_id} at this time.${booking.admin_notes ? ` Reason: ${booking.admin_notes}` : ''}` };
  const slots = booking.slots.map(slot => `${slot.date} ${slot.start_time}-${slot.end_time}`).join(', ');
  return { to: customerEmail, subject: `Alternative slots for ${booking.order_id}`, text: `One Call Home Solution\nAvailable alternative slots for ${booking.order_id}: ${slots || 'Please contact us'}. Track your booking on the website using your order ID and phone number to select a slot.` };
}

async function reserveAttempt(db: Database, bookingId: string, recipient: string, type: EmailType) {
  return withTransaction(db, async transaction => {
    await transaction.query(sql('select id from public.bookings where id=$1 for update', 'select id from bookings where id=? for update'), [bookingId]);
    const sent = await transaction.query(sql('select id from public.email_logs where booking_id=$1 and email_type=$2 and success=true limit 1', 'select id from email_logs where booking_id=? and email_type=? and success=true limit 1'), [bookingId, type]);
    if (sent.rows[0]) return null;
    const previous = await transaction.query<{ attempt: number }>(sql('select coalesce(max(attempt_number),0)::int attempt from public.email_logs where booking_id=$1 and email_type=$2', 'select coalesce(max(attempt_number),0) attempt from email_logs where booking_id=? and email_type=?'), [bookingId, type]);
    const id = randomUUID();
    await transaction.query(sql('insert into public.email_logs (id, booking_id,recipient,email_type,provider_status,success,attempt_number) values ($1,$2,$3,$4,$5,false,$6)', 'insert into email_logs (id, booking_id,recipient,email_type,provider_status,success,attempt_number) values (?,?,?,?,?,false,?)'), [id, bookingId, recipient, type, 'PENDING', (previous.rows[0]?.attempt ?? 0) + 1]);
    return id;
  });
}

export async function sendBookingEmail(db: Database, orderId: string, type: EmailType, emailTransport = transport, from = env.SMTP_FROM, businessEmail = env.BUSINESS_EMAIL) {
  const booking = await bookingForEmail(db, orderId);
  if (type !== 'NEW_BOOKING' && !booking.customer_email) return { type, sent: false, alreadySent: false, skipped: true };
  const content = emailContent(type, booking, businessEmail);
  if (!emailTransport || !from) throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email delivery is not configured');
  const logId = await reserveAttempt(db, booking.id, content.to, type);
  if (!logId) return { type, sent: false, alreadySent: true };
  try {
    const sent = await emailTransport.sendMail({ from, ...content });
    if (!sent || typeof sent !== 'object') throw new ApiError(502, 'EMAIL_PROVIDER_RESPONSE_INVALID', 'Email provider returned an invalid response');
    await db.query(sql('update public.email_logs set provider_status=$1,provider_message_id=$2,success=true,error_message=null where id=$3', 'update email_logs set provider_status=?,provider_message_id=?,success=true,error_message=null where id=?'), ['ACCEPTED', typeof sent.messageId === 'string' ? sent.messageId : null, logId]);
    return { type, sent: true, alreadySent: false };
  } catch (error) {
    const message = error instanceof ApiError ? error.message : 'Email delivery failed';
    await db.query(sql('update public.email_logs set provider_status=$1,error_message=$2,success=false where id=$3', 'update email_logs set provider_status=?,error_message=?,success=false where id=?'), ['FAILED', message.slice(0, 500), logId]);
    throw error instanceof ApiError ? error : new ApiError(502, 'EMAIL_DELIVERY_FAILED', 'Email delivery failed');
  }
}

export async function trySendBookingEmail(db: Database, orderId: string, type: EmailType) {
  try { return await sendBookingEmail(db, orderId, type); } catch (error) { return { type, sent: false, alreadySent: false, error: error instanceof ApiError ? error.code : 'EMAIL_DELIVERY_FAILED' }; }
}
