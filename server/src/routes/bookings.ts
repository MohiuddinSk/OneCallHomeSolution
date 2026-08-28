import { Router } from 'express';
import multer from 'multer';
import type { Database } from '../db/pool.js';
import { addNegotiation, createBooking, getTracking, respondToCounter, selectAlternativeSlot, uploadScreenshot, screenshotFor } from '../services/booking-service.js';
import { negotiationLimiter, trackingLimiter, bookingLimiter } from '../middleware/rate-limiters.js';
import { counterResponseSchema, createBookingSchema, negotiationSchema, orderIdSchema, phoneParamSchema, selectSlotSchema, trackingSchema } from '../validators/booking.js';
import { parseInput } from '../utils/validation.js';
import { trySendBookingEmail } from '../services/email-service.js';
import { sendBookingCreatedWhatsApps, sendBookingReceivedCustomer, sendCustomerOfferAdmin, sendNewBookingAdmin, trySendWhatsApp } from '../services/whatsapp-service.js';

const multerScreenshot = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

export function bookingsRouter(db: Database) {
  const router = Router();
  router.post('/', bookingLimiter, async (request, response, next) => {
    try { const booking=await createBooking(db, parseInput(createBookingSchema, request.body)); const emailPromise = trySendBookingEmail(db,booking.orderId,'NEW_BOOKING'); const whatsapp = await sendBookingCreatedWhatsApps(() => { console.info('WhatsApp trigger: booking_created_customer'); return sendBookingReceivedCustomer(db, booking.orderId); }, () => { console.info('WhatsApp trigger: booking_created_admin'); return sendNewBookingAdmin(db, booking.orderId); }); const email = await emailPromise; response.status(201).json({ success: true, data: { ...booking, email, whatsapp } }); } catch (error) { next(error); }
  });
  router.post('/:orderId/screenshot', bookingLimiter, multerScreenshot.single('screenshot'), async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); const phone = parseInput(phoneParamSchema, request.body.phone); const result = await uploadScreenshot(db, orderId, phone, request.file); response.status(200).json({ success: true, data: result }); } catch (error) { next(error); }
  });
  router.get('/:orderId/screenshot', trackingLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); const phone = parseInput(phoneParamSchema, request.query.phone); const result = await screenshotFor(db, orderId, phone); if (!result) return response.status(404).json({ success: false, error: { code: 'SCREENSHOT_NOT_FOUND', message: 'No payment screenshot available' } }); response.status(200).json({ success: true, data: { available: true } }); } catch (error) { next(error); }
  });
  router.get('/:orderId', trackingLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); const query = parseInput(trackingSchema, request.query); response.json({ success: true, data: await getTracking(db, orderId, query.phone) }); } catch (error) { next(error); }
  });
  router.post('/:orderId/negotiate', negotiationLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); const booking = await addNegotiation(db, orderId, parseInput(negotiationSchema, request.body)); const whatsapp = await trySendWhatsApp(() => { console.info('WhatsApp trigger: customer_counter_offer'); return sendCustomerOfferAdmin(db, orderId, booking.negotiationId); }); response.json({ success: true, data: { ...booking, whatsapp } }); } catch (error) { next(error); }
  });
  router.post('/:orderId/counter-response', negotiationLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); response.json({ success: true, data: await respondToCounter(db, orderId, parseInput(counterResponseSchema, request.body)) }); } catch (error) { next(error); }
  });
  router.post('/:orderId/select-slot', negotiationLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); response.json({ success: true, data: await selectAlternativeSlot(db, orderId, parseInput(selectSlotSchema, request.body)) }); } catch (error) { next(error); }
  });
  return router;
}
