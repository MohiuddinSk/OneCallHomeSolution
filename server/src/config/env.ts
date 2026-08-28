import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { adminWhatsappPhone, normalizeIndianMobile } from './business.js';

export type WhatsAppConfigSource = 'environment' | 'alias' | 'application-fallback' | 'business-config' | 'production-fallback' | 'disabled' | 'missing';
const verifiedFast2SmsWhatsAppPhoneNumberId = '1155361884336182';

// Test runs provide their own explicit environment file. Loading the developer
// `.env` here would make optional live notification credentials visible to tests.
if (process.env.NODE_ENV !== 'test') config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)) });

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DB_DIALECT: z.enum(['postgres', 'mysql']).default('postgres'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().url().optional(),
  DB_HOST: z.string().min(1).optional(),
  DB_PORT: z.coerce.number().int().positive().max(65535).optional(),
  DB_NAME: z.string().min(1).optional(),
  DB_USER: z.string().min(1).optional(),
  DB_PASSWORD: z.string().min(1).optional(),
  MYSQL_BOOTSTRAP_MODE: z.enum(['info', 'init', 'seed', 'bootstrap-admin', 'smoke', 'migrate']).optional(),
  SESSION_SECRET: z.string().min(32),
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(24 * 60).default(30),
  SESSION_ABSOLUTE_HOURS: z.coerce.number().int().min(1).max(24 * 14).default(12),
  FAST2SMS_API_KEY: z.string().min(1).optional(),
  FAST2SMS_WHATSAPP_WEBHOOK_SECRET: z.string().min(1).optional(),
  WHATSAPP_ENABLED: z.enum(['true', 'false']).optional(),
  OC_WA_ENABLED: z.enum(['true', 'false']).optional(),
  OC_WA_DISABLED: z.enum(['true', 'false']).optional(),
  WHATSAPP_PENDING_STALE_MINUTES: z.coerce.number().int().min(1).max(24 * 60).default(5),
  FAST2SMS_WHATSAPP_PHONE_NUMBER_ID: z.string().min(1).optional(),
  OC_WA_PHONE_ID: z.string().min(1).optional(),
  FAST2SMS_WHATSAPP_API_VERSION: z.string().regex(/^v\d+\.\d+$/).default('v26.0'),
  PUBLIC_APP_URL: z.string().url().optional(),
  WHATSAPP_ADMIN_NUMBER: z.string().min(1).optional(),
  OC_WA_ADMIN_NUMBER: z.string().min(1).optional(),
  WHATSAPP_TEMPLATE_LANGUAGE: z.string().min(1).optional(),
  WHATSAPP_TEMPLATE_BOOKING_RECEIVED: z.string().min(1).default('booking_received_customer'),
  WHATSAPP_TEMPLATE_NEW_BOOKING_ADMIN: z.string().min(1).default('new_booking_admin'),
  WHATSAPP_TEMPLATE_BOOKING_CONFIRMED: z.string().min(1).default('booking_confirmed_customer'),
  WHATSAPP_TEMPLATE_CUSTOMER_OFFER_ADMIN: z.string().min(1).default('customer_counter_offer_admin'),
  WHATSAPP_TEMPLATE_ADMIN_COUNTER_OFFER: z.string().min(1).default('admin_counter_offer_customer'),
  WHATSAPP_TEMPLATE_BOOKING_COMPLETED: z.string().min(1).default('booking_completed_customer'),
  BUSINESS_EMAIL: z.string().email().optional(),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().max(65535).optional(),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASSWORD: z.string().min(1).optional(),
  SMTP_FROM: z.string().email().optional(),
  SUPABASE_PROJECT_REF: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional()
}).superRefine((value, context) => {
  if (value.DB_DIALECT === 'postgres' && !value.DATABASE_URL) {
    context.addIssue({ code: 'custom', path: ['DATABASE_URL'], message: 'DATABASE_URL is required when DB_DIALECT=postgres' });
  }
  if (value.DB_DIALECT === 'mysql') {
    for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'] as const) {
      if (value[key] === undefined) context.addIssue({ code: 'custom', path: [key], message: `${key} is required when DB_DIALECT=mysql` });
    }
  }
});

function sourceFor(original: string | undefined, alias: string | undefined, fallback: WhatsAppConfigSource): WhatsAppConfigSource {
  if (original !== undefined) return 'environment';
  if (alias !== undefined) return 'alias';
  return fallback;
}

export function resolveWhatsAppConfig(input: NodeJS.ProcessEnv, adminPhone: string | null = adminWhatsappPhone) {
  const parsed = environmentSchema.parse(input);
  const phoneNumberIdSource = sourceFor(parsed.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID, parsed.OC_WA_PHONE_ID, 'application-fallback');
  const phoneNumberId = parsed.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID ?? parsed.OC_WA_PHONE_ID ?? verifiedFast2SmsWhatsAppPhoneNumberId;
  const adminNumberSource = sourceFor(parsed.WHATSAPP_ADMIN_NUMBER, parsed.OC_WA_ADMIN_NUMBER, 'business-config');
  const adminNumber = normalizeIndianMobile(parsed.WHATSAPP_ADMIN_NUMBER ?? parsed.OC_WA_ADMIN_NUMBER ?? adminPhone ?? '');
  const templateNamesConfigured = [
    parsed.WHATSAPP_TEMPLATE_BOOKING_RECEIVED, parsed.WHATSAPP_TEMPLATE_NEW_BOOKING_ADMIN,
    parsed.WHATSAPP_TEMPLATE_BOOKING_CONFIRMED, parsed.WHATSAPP_TEMPLATE_CUSTOMER_OFFER_ADMIN,
    parsed.WHATSAPP_TEMPLATE_ADMIN_COUNTER_OFFER, parsed.WHATSAPP_TEMPLATE_BOOKING_COMPLETED
  ].every(Boolean);
  const productionFallbackReady = parsed.NODE_ENV === 'production' && Boolean(parsed.FAST2SMS_API_KEY)
    && Boolean(phoneNumberId) && Boolean(adminNumber) && Boolean(parsed.WHATSAPP_TEMPLATE_LANGUAGE)
    && templateNamesConfigured && parsed.DB_DIALECT === 'mysql';
  let enabled: 'true' | 'false';
  let enabledSource: WhatsAppConfigSource;
  if (parsed.OC_WA_DISABLED === 'true') { enabled = 'false'; enabledSource = 'disabled'; }
  else if (parsed.WHATSAPP_ENABLED !== undefined) { enabled = parsed.WHATSAPP_ENABLED; enabledSource = 'environment'; }
  else if (parsed.OC_WA_ENABLED !== undefined) { enabled = parsed.OC_WA_ENABLED; enabledSource = 'alias'; }
  else { enabled = productionFallbackReady ? 'true' : 'false'; enabledSource = productionFallbackReady ? 'production-fallback' : 'missing'; }
  return {
    ...parsed, WHATSAPP_ENABLED: enabled, FAST2SMS_WHATSAPP_PHONE_NUMBER_ID: phoneNumberId, WHATSAPP_ADMIN_NUMBER: adminNumber,
    WHATSAPP_ENABLED_SOURCE: enabledSource, FAST2SMS_WHATSAPP_PHONE_NUMBER_ID_SOURCE: phoneNumberIdSource,
    WHATSAPP_ADMIN_NUMBER_SOURCE: adminNumber ? adminNumberSource : 'missing' as WhatsAppConfigSource,
    WHATSAPP_TEMPLATE_NAMES_CONFIGURED: templateNamesConfigured
  };
}

export const env = resolveWhatsAppConfig(process.env);
