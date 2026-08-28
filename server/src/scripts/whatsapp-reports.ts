import { env } from '../config/env.js';

function mask(value: unknown) { const text = typeof value === 'string' ? value : ''; return text.length >= 4 ? `${'*'.repeat(Math.max(0, text.length - 4))}${text.slice(-4)}` : '***'; }
function record(value: unknown): Record<string, unknown> | null { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null; }

export async function runWhatsAppReports(fetchImpl: typeof fetch = fetch) {
  if (!env.FAST2SMS_API_KEY) throw new Error('FAST2SMS_API_KEY is required');
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const response = await fetchImpl(`https://www.fast2sms.com/dev/whatsapp_logs?from_date=${today}&to_date=${today}`, { headers: { Authorization: env.FAST2SMS_API_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  let body: unknown = null; try { body = await response.json(); } catch { /* safe compact output below */ }
  if (!response.ok) throw new Error(`Fast2SMS reports request failed with HTTP ${response.status}`);
  const top = record(body); const rows = Array.isArray(top?.data) ? top!.data : Array.isArray(top?.whatsapp_logs) ? top!.whatsapp_logs : [];
  const reports = rows.filter((row): row is Record<string, unknown> => Boolean(record(row))).map(row => ({ request_id: row.request_id ?? null, recipient: mask(row.recipient_id ?? row.phone ?? row.to), status: row.status ?? 'UNKNOWN', timestamp: row.timestamp ?? row.created_at ?? null, error: record(row.error)?.message ?? null }));
  console.log(reports);
  return reports;
}

if (process.argv[1]?.endsWith('whatsapp-reports.ts')) void runWhatsAppReports();
