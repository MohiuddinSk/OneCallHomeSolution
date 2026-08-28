import { timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import type { Database } from '../db/pool.js';
import { fast2SmsDeliveryStatus, updateWhatsAppDeliveryStatus } from '../services/whatsapp-service.js';

function secretMatches(value: string | undefined, secret: string) {
  if (!value) return false;
  const left = Buffer.from(value); const right = Buffer.from(secret);
  return left.length === right.length && timingSafeEqual(left, right);
}
function safeFailure(value: unknown) {
  const error = Array.isArray(value) ? value[0] : value;
  if (!error || typeof error !== 'object') return undefined;
  const row = error as Record<string, unknown>;
  const code = typeof row.code === 'string' ? row.code.slice(0, 100) : 'PROVIDER_FAILURE';
  const message = typeof row.message === 'string' ? row.message.slice(0, 500) : 'WhatsApp delivery failed';
  return { code, message };
}

export function fast2SmsWebhookRouter(db: Database) {
  const router = Router();
  router.post('/', async (request, response, next) => {
    const secret = env.FAST2SMS_WHATSAPP_WEBHOOK_SECRET;
    if (!secret) return response.status(env.NODE_ENV === 'production' ? 404 : 403).json({ success: false });
    if (!secretMatches(request.header('X-OneCall-Webhook-Secret'), secret)) return response.status(401).json({ success: false });
    try {
      const reports = request.body && typeof request.body === 'object' && Array.isArray((request.body as Record<string, unknown>).whatsapp_reports) ? (request.body as { whatsapp_reports: unknown[] }).whatsapp_reports : [];
      for (const report of reports) {
        if (!report || typeof report !== 'object') continue;
        const row = report as Record<string, unknown>;
        if (row.type !== 'status_update' || typeof row.request_id !== 'string') continue;
        const status = fast2SmsDeliveryStatus(row.status); if (!status) continue;
        await updateWhatsAppDeliveryStatus(db, row.request_id, status, status === 'FAILED' ? safeFailure(row.errors) : undefined);
      }
      return response.status(200).json({ success: true });
    } catch (error) { next(error); }
  });
  return router;
}
