import { Router } from 'express';
import type { Database } from '../db/pool.js';
import { requireAuthentication, requireRole } from '../middleware/auth.js';
import { addAdminSlot, adminBooking, adminServices, adminScreenshotUrl, completeBooking, confirmBooking, counterBooking, deleteCompletedBooking, listAdminBookings, rejectBooking, rejectPayment, sendBookingReminder, updateAdminService, updateAdminServicesBulk, updateWorker, verifyPayment, workers } from '../services/admin-service.js';
import { bookingQuerySchema, confirmSchema, counterSchema, orderSchema, rejectSchema, serviceBulkUpdateSchema, serviceUpdateSchema, slotSchema, workerStatusSchema } from '../validators/admin.js';
import { parseInput } from '../utils/validation.js';
import { emailTypeSchema } from '../validators/admin.js';
import { sendBookingEmail, trySendBookingEmail } from '../services/email-service.js';
import { sendAdminCounterOffer, sendBookingCompleted, sendBookingConfirmed, trySendWhatsApp } from '../services/whatsapp-service.js';

export function adminRouter(db: Database) {
  const router = Router();
  router.use(requireAuthentication(db));
  router.get('/session', (request, response) => response.json({ success: true, data: { admin: request.admin } }));
  router.get('/super-admin', requireRole('SUPER_ADMIN'), (_request, response) => response.json({ success: true, data: { authorized: true } }));
  router.get('/bookings', async (req,res,next)=>{try{res.json({success:true,data:await listAdminBookings(db,parseInput(bookingQuerySchema,req.query))})}catch(e){next(e)}});
  router.get('/bookings/:orderId', async (req,res,next)=>{try{res.json({success:true,data:await adminBooking(db,parseInput(orderSchema,req.params.orderId))})}catch(e){next(e)}});
  router.get('/bookings/:orderId/screenshot', async (req,res,next)=>{try{res.json({success:true,data:await adminScreenshotUrl(db,parseInput(orderSchema,req.params.orderId))})}catch(e){next(e)}});
  router.post('/bookings/:orderId/payment/verify', async (req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);res.json({success:true,data:await verifyPayment(db,orderId,req.admin!.id)})}catch(e){next(e)}});
  router.post('/bookings/:orderId/payment/reject', async (req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);res.json({success:true,data:await rejectPayment(db,orderId,req.admin!.id)})}catch(e){next(e)}});
  router.post('/bookings/:orderId/confirm', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);const booking=await confirmBooking(db,orderId,parseInput(confirmSchema,req.body));const [whatsapp,email]=await Promise.all([trySendWhatsApp(()=>{console.info('WhatsApp trigger: booking_confirmed');return sendBookingConfirmed(db,orderId)}),trySendBookingEmail(db,orderId,'BOOKING_CONFIRMED')]);res.json({success:true,data:{...booking,whatsapp,email}})}catch(e){next(e)}});
  router.post('/bookings/:orderId/reject', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);const booking=await rejectBooking(db,orderId,parseInput(rejectSchema,req.body).reason);const email=await trySendBookingEmail(db,orderId,'BOOKING_REJECTED');res.json({success:true,data:{...booking,email}})}catch(e){next(e)}});
  router.post('/bookings/:orderId/counter', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);const booking=await counterBooking(db,orderId,parseInput(counterSchema,req.body));const [whatsapp,email]=await Promise.all([trySendWhatsApp(()=>{console.info('WhatsApp trigger: admin_counter_offer');return sendAdminCounterOffer(db,orderId,booking.negotiationId)}),trySendBookingEmail(db,orderId,'COUNTER_OFFER')]);res.json({success:true,data:{...booking,whatsapp,email}})}catch(e){next(e)}});
  router.post('/bookings/:orderId/slots', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);const slot=await addAdminSlot(db,orderId,parseInput(slotSchema,req.body));const email=await trySendBookingEmail(db,orderId,'ALTERNATIVE_SLOTS');res.status(201).json({success:true,data:{...slot,email}})}catch(e){next(e)}});
  router.post('/bookings/:orderId/complete', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);const booking=await completeBooking(db,orderId);const whatsapp=await trySendWhatsApp(()=>{console.info('WhatsApp trigger: booking_completed');return sendBookingCompleted(db,orderId)});res.json({success:true,data:{...booking,whatsapp}})}catch(e){next(e)}});
  router.post('/bookings/:orderId/reminder', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);res.json({success:true,data:await sendBookingReminder(db,orderId)})}catch(e){next(e)}});
  router.delete('/bookings/:orderId', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);res.json({success:true,data:await deleteCompletedBooking(db,orderId)})}catch(e){next(e)}});
  router.post('/bookings/:orderId/email/:type/retry', async(req,res,next)=>{try{const orderId=parseInput(orderSchema,req.params.orderId);res.json({success:true,data:await sendBookingEmail(db,orderId,parseInput(emailTypeSchema,req.params.type))})}catch(e){next(e)}});
  router.get('/services', async(_req,res,next)=>{try{res.json({success:true,data:await adminServices(db)})}catch(e){next(e)}});
  router.patch('/services/bulk', async(req,res,next)=>{try{const services=parseInput(serviceBulkUpdateSchema,req.body).services;res.json({success:true,data:await updateAdminServicesBulk(db,services)})}catch(e){const error=e as { code?: unknown; status?: unknown };console.error('Bulk service update failed',{code:typeof error.code==='string'?error.code:'UNKNOWN',status:typeof error.status==='number'?error.status:500,itemCount:Array.isArray(req.body?.services)?req.body.services.length:0});next(e)}});
  router.patch('/services/:id', async(req,res,next)=>{try{res.json({success:true,data:await updateAdminService(db,req.params.id ?? '',parseInput(serviceUpdateSchema,req.body))})}catch(e){next(e)}});
  router.get('/workers', requireRole('SUPER_ADMIN'), async(_req,res,next)=>{try{res.json({success:true,data:await workers(db)})}catch(e){next(e)}});
  router.patch('/workers/:id', requireRole('SUPER_ADMIN'), async(req,res,next)=>{try{const id=req.params.id;res.json({success:true,data:await updateWorker(db,typeof id==='string'?id:'',parseInput(workerStatusSchema,req.body).status)})}catch(e){next(e)}});
  return router;
}
