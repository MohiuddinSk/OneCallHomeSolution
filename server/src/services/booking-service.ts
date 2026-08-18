import type { PoolClient } from 'pg';
import type { Database } from '../db/pool.js';
import { withTransaction } from '../db/pool.js';
import { ApiError } from '../errors.js';
import type { createBookingSchema, negotiationSchema } from '../validators/booking.js';
import type { z } from 'zod';
import { uploadPaymentScreenshot } from './storage-service.js';

type CreateBooking = z.infer<typeof createBookingSchema>;
type Negotiation = z.infer<typeof negotiationSchema>;
type BookingRow = { id: string; order_id: string; booking_status: string; negotiation_status: string; original_price: string | null; customer_offer: string | null; requested_date: string; requested_time: string };
type OwnedBooking = BookingRow & { counter_price: string | null };

async function ownedBooking(client: PoolClient, orderId: string, phone: string, lock = false) {
  const result = await client.query<OwnedBooking>(`select id, order_id, booking_status, negotiation_status, original_price::text, customer_offer::text, counter_price::text, requested_date::text, requested_time::text
    from public.bookings where order_id = $1 and customer_phone = $2${lock ? ' for update' : ''}`, [orderId, phone]);
  if (!result.rows[0]) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  return result.rows[0];
}

export async function createBooking(db: Database, input: CreateBooking) {
  return withTransaction(db, async (client) => {
    const service = await client.query<{ starting_price: string | null; active: boolean }>('select starting_price::text, active from public.services where id = $1 for share', [input.serviceId]);
    if (!service.rows[0]) throw new ApiError(404, 'SERVICE_NOT_FOUND', 'Service not found');
    if (!service.rows[0].active) throw new ApiError(409, 'SERVICE_INACTIVE', 'This service is not currently available');
    const hasOffer = input.customerOffer !== undefined;
    const paymentMethod = input.paymentMethod ?? 'cash';
    const paymentVerificationStatus = paymentMethod === 'upi' ? 'pending_verification' : 'not_required';
    const booking = await client.query<BookingRow>(`insert into public.bookings
      (customer_name, customer_phone, customer_email, address, service_id, original_price, customer_offer, requested_date, requested_time, customer_notes, booking_status, negotiation_status, payment_method, payment_verification_status)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      returning id, order_id, booking_status, negotiation_status, original_price::text, customer_offer::text, requested_date::text, requested_time::text`,
      [input.customerName, input.customerPhone, input.customerEmail ?? null, input.address, input.serviceId, service.rows[0].starting_price, input.customerOffer ?? null, input.requestedDate, input.requestedTime, input.customerNotes ?? null, hasOffer ? 'NEGOTIATING' : 'PENDING', hasOffer ? 'CUSTOMER_OFFERED' : 'NOT_REQUESTED', paymentMethod, paymentVerificationStatus]);
    const row = booking.rows[0]!;
    if (hasOffer) await client.query('insert into public.booking_negotiations (booking_id, actor, offered_price, message) values ($1, $2, $3, $4)', [row.id, 'CUSTOMER', input.customerOffer, input.negotiationMessage ?? null]);
    return { orderId: row.order_id, status: row.booking_status, negotiationStatus: row.negotiation_status, originalPrice: row.original_price, customerOffer: row.customer_offer, requestedDate: row.requested_date, requestedTime: row.requested_time, paymentMethod, paymentVerificationStatus };
  });
}

export async function getTracking(db: Database, orderId: string, phone: string) {
  const booking = await db.query<{ order_id: string; booking_status: string; negotiation_status: string; payment_status: string; payment_method: string; payment_verification_status: string; original_price: string | null; customer_offer: string | null; counter_price: string | null; accepted_price: string | null; requested_date: string; requested_time: string; confirmed_date: string | null; confirmed_time: string | null; service_name: string; category_name: string }>(`select b.order_id, b.booking_status, b.negotiation_status, b.payment_status, b.payment_method, b.payment_verification_status, b.original_price::text, b.customer_offer::text, b.counter_price::text, b.accepted_price::text, b.requested_date::text, b.requested_time::text, b.confirmed_date::text, b.confirmed_time::text, s.name as service_name, c.name as category_name
    from public.bookings b join public.services s on s.id=b.service_id join public.service_categories c on c.id=s.category_id where b.order_id=$1 and b.customer_phone=$2`, [orderId, phone]);
  if (!booking.rows[0]) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  const negotiations = await db.query<{ actor: string; offered_price: string; message: string | null; created_at: string }>('select actor, offered_price::text, message, created_at::text from public.booking_negotiations where booking_id=(select id from public.bookings where order_id=$1 and customer_phone=$2) order by created_at', [orderId, phone]);
  const slots = await db.query<{ id: string; date: string; start_time: string; end_time: string; status: string }>('select id, date::text, start_time::text, end_time::text, status from public.booking_alternative_slots where booking_id=(select id from public.bookings where order_id=$1 and customer_phone=$2) order by date, start_time', [orderId, phone]);
  return { ...booking.rows[0], negotiations: negotiations.rows, alternativeSlots: slots.rows };
}

export async function addNegotiation(db: Database, orderId: string, input: Negotiation) {
  return withTransaction(db, async (client) => {
    const booking = await ownedBooking(client, orderId, input.phone, true);
    if (!['PENDING', 'NEGOTIATING', 'AWAITING_CUSTOMER'].includes(booking.booking_status)) throw new ApiError(409, 'BOOKING_NOT_NEGOTIABLE', 'This booking cannot be negotiated');
    await client.query('insert into public.booking_negotiations (booking_id, actor, offered_price, message) values ($1,$2,$3,$4)', [booking.id, 'CUSTOMER', input.offeredPrice, input.message ?? null]);
    await client.query("update public.bookings set customer_offer=$1, booking_status='NEGOTIATING', negotiation_status='CUSTOMER_OFFERED' where id=$2", [input.offeredPrice, booking.id]);
    return { orderId: booking.order_id, status: 'NEGOTIATING', negotiationStatus: 'CUSTOMER_OFFERED' };
  });
}

export async function respondToCounter(db: Database, orderId: string, input: { phone: string; action: 'ACCEPT' | 'DECLINE' | 'CONTINUE'; message?: string }) {
  return withTransaction(db, async (client) => {
    const booking = await ownedBooking(client, orderId, input.phone, true);
    if (booking.booking_status !== 'AWAITING_CUSTOMER' || booking.counter_price === null) throw new ApiError(409, 'COUNTER_RESPONSE_NOT_ALLOWED', 'There is no counter offer awaiting a response');
    const status = input.action === 'ACCEPT' ? 'PENDING' : 'NEGOTIATING';
    const negotiationStatus = input.action === 'ACCEPT' ? 'ACCEPTED' : input.action === 'DECLINE' ? 'REJECTED' : 'ADMIN_COUNTERED';
    await client.query('update public.bookings set booking_status=$1, negotiation_status=$2 where id=$3', [status, negotiationStatus, booking.id]);
    return { orderId: booking.order_id, status, negotiationStatus, nextAction: input.action === 'CONTINUE' ? 'SUBMIT_OFFER' : 'AWAIT_ADMIN' };
  });
}

export async function selectAlternativeSlot(db: Database, orderId: string, input: { phone: string; slotId: string }) {
  return withTransaction(db, async (client) => {
    const booking = await ownedBooking(client, orderId, input.phone, true);
    if (['CONFIRMED', 'COMPLETED', 'REJECTED', 'CANCELLED'].includes(booking.booking_status)) throw new ApiError(409, 'SLOT_NOT_AVAILABLE', 'This time slot is not available');
    const slots = await client.query<{ id: string; date: string; start_time: string; status: string }>('select id, date::text, start_time::text, status from public.booking_alternative_slots where id=$1 and booking_id=$2 for update', [input.slotId, booking.id]);
    const slot = slots.rows[0];
    if (!slot || slot.status !== 'PROPOSED' || slot.date < new Date().toISOString().slice(0, 10)) throw new ApiError(409, 'SLOT_NOT_AVAILABLE', 'This time slot is not available');
    await client.query("update public.booking_alternative_slots set status='SELECTED', selected_at=now() where id=$1", [slot.id]);
    await client.query("update public.booking_alternative_slots set status='REJECTED' where booking_id=$1 and id<>$2 and status='PROPOSED'", [booking.id, slot.id]);
    await client.query("update public.bookings set requested_date=$1, requested_time=$2, booking_status=case when booking_status='AWAITING_CUSTOMER' then 'PENDING'::public.booking_status else booking_status end where id=$3", [slot.date, slot.start_time, booking.id]);
    return { orderId: booking.order_id, requestedDate: slot.date, requestedTime: slot.start_time, status: booking.booking_status === 'AWAITING_CUSTOMER' ? 'PENDING' : booking.booking_status };
  });
}

export async function uploadScreenshot(db: Database, orderId: string, phone: string, file: { buffer: Buffer; mimetype: string; size: number } | undefined) {
  if (!file) throw new ApiError(400, 'SCREENSHOT_REQUIRED', 'A payment screenshot is required');
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.mimetype)) throw new ApiError(400, 'INVALID_SCREENSHOT', 'Screenshot must be a JPEG, PNG, or WebP image');
  if (file.size > 5 * 1024 * 1024) throw new ApiError(400, 'SCREENSHOT_TOO_LARGE', 'Screenshot must be 5 MB or smaller');
  return withTransaction(db, async (client) => {
    const booking = await ownedBooking(client, orderId, phone, true);
    if (booking.booking_status === 'REJECTED' || booking.booking_status === 'CANCELLED' || booking.booking_status === 'COMPLETED') throw new ApiError(409, 'BOOKING_NOT_ACTIVE', 'This booking is no longer active');
    const payment = await client.query<{ payment_method: string; payment_verification_status: string; payment_screenshot_path: string | null }>('select payment_method, payment_verification_status, payment_screenshot_path from public.bookings where id=$1 for update', [booking.id]);
    const row = payment.rows[0]!;
    if (row.payment_method !== 'upi') throw new ApiError(409, 'PAYMENT_NOT_UPI', 'Screenshot upload is only available for UPI bookings');
    if (row.payment_verification_status === 'verified') throw new ApiError(409, 'PAYMENT_ALREADY_VERIFIED', 'This payment has already been verified');
    const extension = file.mimetype === 'image/png' ? 'png' : file.mimetype === 'image/webp' ? 'webp' : 'jpg';
    const objectPath = `${booking.id}/${Date.now()}.${extension}`;
    await uploadPaymentScreenshot(file.buffer, file.mimetype, objectPath);
    await client.query("update public.bookings set payment_screenshot_path=$1, payment_verification_status='pending_verification' where id=$2", [objectPath, booking.id]);
    return { orderId: booking.order_id, paymentVerificationStatus: 'pending_verification' };
  });
}

export async function screenshotFor(db: Database, orderId: string, phone: string) {
  const result = await db.query<{ payment_method: string; payment_screenshot_path: string | null }>('select payment_method, payment_screenshot_path from public.bookings where order_id=$1 and customer_phone=$2', [orderId, phone]);
  const row = result.rows[0];
  if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  if (row.payment_method !== 'upi' || !row.payment_screenshot_path) return null;
  return { available: true };
}
