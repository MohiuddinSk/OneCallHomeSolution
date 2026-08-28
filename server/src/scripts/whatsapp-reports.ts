import { env } from '../config/env.js';

function record(value: unknown): Record<string, unknown> | null { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null; }
function localDate(now = new Date()) { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now); const value = (type: string) => parts.find(part => part.type === type)?.value ?? ''; return `${value('year')}-${value('month')}-${value('day')}`; }
export function validReportDate(value: string) { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const [year, month, day] = value.split('-').map(Number); const date = new Date(Date.UTC(year!, month! - 1, day!)); return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day; }
export function reportDateRange(args: string[], now = new Date()) {
  if (args.length === 0) { const today = localDate(now); return { from: today, to: today }; }
  if (args.length !== 2 || !validReportDate(args[0]!) || !validReportDate(args[1]!)) throw new Error('Usage: npm run whatsapp:reports -- [YYYY-MM-DD YYYY-MM-DD]');
  const [from, to] = args; if (from! > to!) throw new Error('Report date range is invalid: from must not be after to');
  if ((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 > 2) throw new Error('Report date range must be within the recent 3-day Fast2SMS window');
  return { from: from!, to: to! };
}
function mask(value: unknown) { const text = typeof value === 'string' ? value : ''; return text.length >= 6 ? `${text.slice(0, 4)}${'*'.repeat(Math.max(1, text.length - 6))}${text.slice(-2)}` : '***'; }
function safeProviderError(body: unknown) { const top = record(body); const error = record(top?.error) ?? record(record(top?.data)?.error); return { errorCode: typeof error?.code === 'string' ? error.code.slice(0, 100) : null, message: typeof error?.message === 'string' ? error.message.slice(0, 500) : null }; }

export async function runWhatsAppReports(args: string[] = [], fetchImpl: typeof fetch = fetch, now = new Date()) {
  if (!env.FAST2SMS_API_KEY) throw new Error('FAST2SMS_API_KEY is required');
  const { from, to } = reportDateRange(args, now); const url = new URL('https://www.fast2sms.com/dev/whatsapp_logs'); url.search = new URLSearchParams({ from, to }).toString();
  const response = await fetchImpl(url, { headers: { Authorization: env.FAST2SMS_API_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  let body: unknown = null; try { body = await response.json(); } catch { /* safe compact output below */ }
  if (!response.ok) { const failure = safeProviderError(body); console.error('Fast2SMS reports request failed', { httpStatus: response.status, ...failure }); throw new Error(`Fast2SMS reports request failed with HTTP ${response.status}`); }
  const top = record(body); const rows = Array.isArray(top?.data) ? top!.data : Array.isArray(top?.whatsapp_logs) ? top!.whatsapp_logs : [];
  const reports = rows.filter((row): row is Record<string, unknown> => Boolean(record(row))).map(row => { const failure = safeProviderError(row); return { request_id: row.request_id ?? null, recipient: mask(row.recipient_id ?? row.phone ?? row.to), status: row.status ?? 'UNKNOWN', timestamp: row.timestamp ?? row.created_at ?? null, error_code: failure.errorCode, error_message: failure.message }; });
  console.log(reports); return reports;
}

if (process.argv[1]?.endsWith('whatsapp-reports.ts')) void runWhatsAppReports(process.argv.slice(2));
