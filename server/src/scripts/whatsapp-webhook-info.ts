import { env } from '../config/env.js';

if (process.argv[1]?.endsWith('whatsapp-webhook-info.ts')) console.log({ webhookUrl: 'https://onecallhomesolutions.in/api/webhooks/fast2sms/whatsapp', webhookSecretConfigured: Boolean(env.FAST2SMS_WHATSAPP_WEBHOOK_SECRET) });
