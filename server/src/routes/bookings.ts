import { Router } from 'express';
import type { Database } from '../db/pool.js';
import { addNegotiation, createBooking, getTracking, respondToCounter, selectAlternativeSlot } from '../services/booking-service.js';
import { negotiationLimiter, trackingLimiter, bookingLimiter } from '../middleware/rate-limiters.js';
import { counterResponseSchema, createBookingSchema, negotiationSchema, orderIdSchema, selectSlotSchema, trackingSchema } from '../validators/booking.js';
import { parseInput } from '../utils/validation.js';
import { trySendBookingEmail } from '../services/email-service.js';

export function bookingsRouter(db: Database) {
  const router = Router();
  router.post('/', bookingLimiter, async (request, response, next) => {
    try { const booking=await createBooking(db, parseInput(createBookingSchema, request.body)); const email=await trySendBookingEmail(db,booking.orderId,'NEW_BOOKING'); response.status(201).json({ success: true, data: { ...booking, email } }); } catch (error) { next(error); }
  });
  router.get('/:orderId', trackingLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); const query = parseInput(trackingSchema, request.query); response.json({ success: true, data: await getTracking(db, orderId, query.phone) }); } catch (error) { next(error); }
  });
  router.post('/:orderId/negotiate', negotiationLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); response.json({ success: true, data: await addNegotiation(db, orderId, parseInput(negotiationSchema, request.body)) }); } catch (error) { next(error); }
  });
  router.post('/:orderId/counter-response', negotiationLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); response.json({ success: true, data: await respondToCounter(db, orderId, parseInput(counterResponseSchema, request.body)) }); } catch (error) { next(error); }
  });
  router.post('/:orderId/select-slot', negotiationLimiter, async (request, response, next) => {
    try { const orderId = parseInput(orderIdSchema, request.params.orderId); response.json({ success: true, data: await selectAlternativeSlot(db, orderId, parseInput(selectSlotSchema, request.body)) }); } catch (error) { next(error); }
  });
  return router;
}
