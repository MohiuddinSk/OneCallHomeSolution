import { z } from 'zod';

const phone = z.string().trim().min(7).max(20).regex(/^[+0-9() -]+$/, 'Invalid phone number');
const money = z.coerce.number().finite().min(0).max(99_999_999);
function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts();
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
const appointmentDate = z.string().date().refine((value) => value >= indiaToday(), { message: 'Date cannot be in the past' });
export const orderIdSchema = z.string().regex(/^OC-\d{8}-\d{4,}$/);
export const phoneParamSchema = phone;
export const trackingSchema = z.object({ phone });

export const createBookingSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: phone,
  customerEmail: z.string().trim().email().max(254).optional(),
  address: z.string().trim().min(5).max(1000),
  serviceId: z.string().uuid(),
  requestedDate: appointmentDate,
  requestedTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
  customerOffer: money.optional(),
  negotiationMessage: z.string().trim().min(1).max(1000).optional(),
  customerNotes: z.string().trim().max(2000).optional(),
  paymentMethod: z.enum(['cash', 'upi']).default('cash')
}).superRefine((value, context) => {
  if (value.negotiationMessage && value.customerOffer === undefined) {
    context.addIssue({ code: 'custom', path: ['customerOffer'], message: 'An offer is required with a negotiation message' });
  }
});

export const negotiationSchema = z.object({ phone, offeredPrice: money, message: z.string().trim().max(1000).optional() });
export const counterResponseSchema = z.object({ phone, action: z.enum(['ACCEPT', 'DECLINE', 'CONTINUE']), message: z.string().trim().max(1000).optional() });
export const selectSlotSchema = z.object({ phone, slotId: z.string().uuid() });
