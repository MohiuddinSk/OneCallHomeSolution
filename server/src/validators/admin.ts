import { z } from 'zod';

const money = z.coerce.number().finite().min(0).max(99_999_999);
function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts();
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
const date = z.string().date().refine((value) => value >= indiaToday(), { message: 'Date cannot be in the past' });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const bookingQuerySchema = z.object({ status: z.enum(['PENDING','NEGOTIATING','AWAITING_CUSTOMER','CONFIRMED','COMPLETED','REJECTED','CANCELLED']).optional(), search: z.string().trim().max(120).optional() });
export const orderSchema = z.string().regex(/^OC-\d{8}-\d{4,}$/);
export const confirmSchema = z.object({ acceptedPrice: money, confirmedDate: date, confirmedTime: time, adminNotes: z.string().trim().max(2000).optional() });
export const rejectSchema = z.object({ reason: z.string().trim().max(2000).optional() });
export const counterSchema = z.object({ counterPrice: money, message: z.string().trim().max(1000).optional() });
export const slotSchema = z.object({ date, startTime: time, endTime: time }).refine((v) => v.endTime > v.startTime, { message: 'End time must be after start time' });
export const serviceUpdateSchema = z.object({ startingPrice: money.nullable().optional(), active: z.boolean().optional() }).refine((v) => v.startingPrice !== undefined || v.active !== undefined);
export const serviceBulkUpdateSchema = z.object({ services: z.array(z.object({ id: z.string().uuid(), startingPrice: money.nullable(), active: z.boolean() })).min(1).max(100) }).superRefine((value, context) => { const ids = new Set<string>(); value.services.forEach((service, index) => { if (ids.has(service.id)) context.addIssue({ code: 'custom', path: ['services', index, 'id'], message: 'Duplicate service ID' }); ids.add(service.id); }); });
export const workerStatusSchema = z.object({ status: z.enum(['PENDING','APPROVED','REJECTED']) });
export const smsTypeSchema = z.enum(['CONFIRMATION', 'COUNTER_OFFER', 'REJECTION', 'ALTERNATIVE_SLOT', 'REMINDER']);
export const emailTypeSchema = z.enum(['NEW_BOOKING', 'BOOKING_CONFIRMED', 'COUNTER_OFFER', 'BOOKING_REJECTED', 'ALTERNATIVE_SLOTS']);
