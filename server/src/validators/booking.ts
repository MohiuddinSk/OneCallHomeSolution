import { z } from 'zod';
import { normalizeIndianMobile, validateStructuredAddress } from '@onecall/shared';

export const indianMobileSchema = z.string().trim().max(24).transform((value, context) => {
  const normalized = normalizeIndianMobile(value);
  if (!normalized) { context.addIssue({ code: 'custom', message: 'Enter a valid 10-digit Indian mobile number.' }); return z.NEVER; }
  return normalized;
});
const money = z.coerce.number().finite().min(0).max(99_999_999);
function indiaNow() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts();
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = (get('hour') === '24' ? '00' : get('hour')).padStart(2, '0');
  const minute = get('minute').padStart(2, '0');
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${hour}:${minute}` };
}
function indiaToday() {
  return indiaNow().date;
}
const appointmentDate = z.string().date().refine((value) => value >= indiaToday(), { message: 'Date cannot be in the past' });
const bookingSlotTimes = ['09:00', '12:00', '15:00', '18:00'] as const;
export const orderIdSchema = z.string().regex(/^OC-\d{8}-\d{4,}$/);
export const phoneParamSchema = indianMobileSchema;
export const trackingSchema = z.object({ phone: indianMobileSchema });

export const createBookingSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: indianMobileSchema,
  customerEmail: z.string().trim().email().max(254).optional(),
  houseUnit: z.string(), buildingStreet: z.string(), areaLocality: z.string(), landmark: z.string().optional(), city: z.string(),
  serviceId: z.string().uuid(),
  requestedDate: appointmentDate,
  requestedTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).refine((value) => (bookingSlotTimes as readonly string[]).includes(value.slice(0, 5)), { message: 'Invalid time slot' }),
  customerOffer: money.optional(),
  negotiationMessage: z.string().trim().min(1).max(1000).optional(),
  customerNotes: z.string().trim().max(2000).optional(),
  paymentMethod: z.enum(['cash', 'upi']).default('cash')
}).superRefine((value, context) => {
  const address = validateStructuredAddress(value);
  for (const [field, message] of Object.entries(address.errors)) context.addIssue({ code: 'custom', path: [field], message });
  if (value.negotiationMessage && value.customerOffer === undefined) {
    context.addIssue({ code: 'custom', path: ['customerOffer'], message: 'An offer is required with a negotiation message' });
  }
  const now = indiaNow();
  if (value.requestedDate === now.date && value.requestedTime.slice(0, 5) <= now.time) {
    context.addIssue({ code: 'custom', path: ['requestedTime'], message: 'Time slot is no longer available' });
  }
});

export const negotiationSchema = z.object({ phone: indianMobileSchema, offeredPrice: money, message: z.string().trim().max(1000).optional() });
export const counterResponseSchema = z.object({ phone: indianMobileSchema, action: z.enum(['ACCEPT', 'DECLINE', 'CONTINUE']), message: z.string().trim().max(1000).optional() });
export const selectSlotSchema = z.object({ phone: indianMobileSchema, slotId: z.string().uuid() });
