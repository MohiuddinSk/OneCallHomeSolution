import { env } from '../config/env.js';
import { database } from '../db/pool.js';
import { fast2SmsDeliveryStatus, updateWhatsAppDeliveryStatus } from '../services/whatsapp-service.js';

function record(value: unknown): Record<string, unknown> | null { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null; }
function valueAt(body: unknown, key: string) { const top = record(body); const data = record(top?.data); return top?.[key] ?? data?.[key]; }

export async function runWhatsAppStatus(requestId: string, update = false, fetchImpl: typeof fetch = fetch) {
  if (!env.FAST2SMS_API_KEY) throw new Error('FAST2SMS_API_KEY is required');
  const response = await fetchImpl(`https://www.fast2sms.com/dev/whatsapp/${encodeURIComponent(requestId)}`, { headers: { Authorization: env.FAST2SMS_API_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  let body: unknown = null; try { body = await response.json(); } catch { /* safe compact output below */ }
  const providerStatus = valueAt(body, 'status'); const status = fast2SmsDeliveryStatus(providerStatus);
  const error = record(valueAt(body, 'error'));
  const result = { request_id: requestId, status: status ?? 'UNKNOWN', timestamp: valueAt(body, 'timestamp') ?? valueAt(body, 'created_at') ?? null, error_code: typeof error?.code === 'string' ? error.code : null, error_message: typeof error?.message === 'string' ? error.message : null };
  if (!response.ok) throw new Error(`Fast2SMS status request failed with HTTP ${response.status}`);
  if (update && status) await updateWhatsAppDeliveryStatus(database, requestId, status, status === 'FAILED' ? { code: result.error_code ?? 'PROVIDER_FAILURE', message: result.error_message ?? 'WhatsApp delivery failed' } : undefined);
  console.log(result);
  return result;
}

if (process.argv[1]?.endsWith('whatsapp-status.ts')) {
  const requestId = process.argv[2]; const update = process.argv.includes('--update');
  if (!requestId || requestId === '--update') throw new Error('Usage: npm run whatsapp:status -- <REQUEST_ID> [--update]');
  void runWhatsAppStatus(requestId, update).finally(async () => database.end());
}
