import { env } from '../config/env.js';
import { secretFingerprint } from '../utils/secret-fingerprint.js';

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
export function maskWhatsAppRecipient(value: unknown) { const text = typeof value === 'string' || typeof value === 'number' ? String(value) : ''; return text.length >= 6 ? `${text.slice(0, 4)}${'*'.repeat(Math.max(1, text.length - 6))}${text.slice(-2)}` : '***'; }
function safeProviderError(body: unknown) { const top = record(body); const errors = Array.isArray(top?.errors) ? record(top?.errors[0]) : null; const error = errors ?? record(top?.error) ?? record(record(top?.data)?.error); return { errorCode: typeof error?.code === 'string' ? error.code.slice(0, 100) : null, message: typeof error?.message === 'string' ? error.message.slice(0, 500) : null }; }
export function formatProviderTimestamp(value: unknown) {
  const seconds = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  const date = Number.isSafeInteger(seconds) && seconds > 0 ? new Date(seconds * 1000) : null;
  if (!date || Number.isNaN(date.getTime())) return { utc: null, ist: null };
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? '';
  return { utc: date.toISOString().replace('.000Z', 'Z'), ist: `${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}:${part('second')} IST` };
}

export async function runWhatsAppReports(args: string[] = [], fetchImpl: typeof fetch = fetch, now = new Date()) {
  if (!env.FAST2SMS_API_KEY) throw new Error('FAST2SMS_API_KEY is required');
  const { from, to } = reportDateRange(args, now); const url = new URL('https://www.fast2sms.com/dev/whatsapp_logs'); url.search = new URLSearchParams({ from, to }).toString();
  console.info(`Fast2SMS API key fingerprint: ${secretFingerprint(env.FAST2SMS_API_KEY)}`);
  const response = await fetchImpl(url, { headers: { Authorization: env.FAST2SMS_API_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  let body: unknown = null; try { body = await response.json(); } catch { /* safe compact output below */ }
  if (!response.ok) { const failure = safeProviderError(body); console.error('Fast2SMS reports request failed', { httpStatus: response.status, ...failure }); throw new Error(`Fast2SMS reports request failed with HTTP ${response.status}`); }
  const top = record(body); const rows = Array.isArray(top?.data) ? top!.data : Array.isArray(top?.whatsapp_logs) ? top!.whatsapp_logs : [];
  const reports = rows.filter((row): row is Record<string, unknown> => Boolean(record(row))).map(row => {
    const failure = safeProviderError(row); const timestamp = row.timestamp ?? row.created_at ?? null; const formatted = formatProviderTimestamp(timestamp); const type = typeof row.type === 'string' ? row.type : 'unknown';
    return { type, event: type === 'status_update' ? 'outbound_delivery_report' : 'non_status_event', request_id: row.request_id ?? null, recipient: maskWhatsAppRecipient(row.recipient_id ?? row.mobile ?? row.recipient), status: row.status ?? 'UNKNOWN', timestamp, ...formatted, error_code: failure.errorCode, error_message: failure.message };
  });
  const newest = reports.map(report => ({ report, seconds: typeof report.timestamp === 'number' ? report.timestamp : typeof report.timestamp === 'string' && /^\d+$/.test(report.timestamp) ? Number(report.timestamp) : NaN })).filter(item => Number.isSafeInteger(item.seconds) && item.seconds > 0).sort((left, right) => right.seconds - left.seconds)[0]?.report;
  console.log(reports); console.info('WhatsApp reports summary', { total: reports.length, newestTimestamp: newest?.timestamp ?? null, newestUtc: newest?.utc ?? null, newestIst: newest?.ist ?? null }); return reports;
}

if (process.argv[1]?.endsWith('whatsapp-reports.ts')) void runWhatsAppReports(process.argv.slice(2));
