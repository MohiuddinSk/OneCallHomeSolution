import { env } from '../config/env.js';
import { secretFingerprint } from '../utils/secret-fingerprint.js';

function record(value: unknown): Record<string, unknown> | null { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null; }
function localDate(now = new Date()) { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now); const value = (type: string) => parts.find(part => part.type === type)?.value ?? ''; return `${value('year')}-${value('month')}-${value('day')}`; }
export function validReportDate(value: string) { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const [year, month, day] = value.split('-').map(Number); const date = new Date(Date.UTC(year!, month! - 1, day!)); return date.getUTCFullYear() === year && date.getUTCMonth() === month! - 1 && date.getUTCDate() === day; }
export function reportDateRange(args: string[], now = new Date()) {
  if (args.length === 0) { const today = localDate(now); return { from: today, to: today }; }
  if (args.length !== 2 || !validReportDate(args[0]!) || !validReportDate(args[1]!)) throw new Error('Usage: npm run whatsapp:reports -- [--failed-only] [YYYY-MM-DD YYYY-MM-DD]');
  const [from, to] = args; if (from! > to!) throw new Error('Report date range is invalid: from must not be after to');
  if ((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 > 2) throw new Error('Report date range must be within the recent 3-day Fast2SMS window');
  return { from: from!, to: to! };
}
export function reportOptions(args: string[], now = new Date()) {
  const failedOnly = args.filter(arg => arg === '--failed-only');
  if (failedOnly.length > 1) throw new Error('--failed-only may be specified only once');
  return { ...reportDateRange(args.filter(arg => arg !== '--failed-only'), now), failedOnly: failedOnly.length === 1 };
}
export function maskWhatsAppRecipient(value: unknown) { const text = typeof value === 'string' || typeof value === 'number' ? String(value) : ''; return text.length >= 6 ? `${text.slice(0, 4)}${'*'.repeat(Math.max(1, text.length - 6))}${text.slice(-2)}` : '***'; }
function sanitize(value: unknown, maximum = 500) {
  let text: string | null = typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : null;
  if (!text && (record(value) || Array.isArray(value))) try { text = JSON.stringify(value); } catch { text = null; }
  return text ? text.replace(/\+?\d[\d\s()-]{7,}\d/g, (phone) => maskWhatsAppRecipient(phone.replace(/\D/g, ''))).slice(0, maximum) : null;
}
function valueShape(value: unknown) { if (value === null) return 'null'; if (Array.isArray(value)) return 'array'; return typeof value; }

export type ProviderDiagnostics = { provider_error_code: string | null; provider_error_title: string | null; provider_error_message: string | null; provider_error_details: string | null };
export function extractProviderDiagnostics(value: unknown): ProviderDiagnostics {
  const top = record(value); const errors = top?.errors;
  const candidates = [Array.isArray(errors) ? errors[0] : errors, top?.error, record(top?.data)?.error];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') return { provider_error_code: null, provider_error_title: null, provider_error_message: sanitize(candidate), provider_error_details: null };
    const error = record(candidate); if (!error) continue;
    const errorData = record(error.error_data);
    const extracted = { provider_error_code: sanitize(error.code ?? error.error_code, 100), provider_error_title: sanitize(error.title, 200), provider_error_message: sanitize(error.message ?? error.description ?? error.reason), provider_error_details: sanitize(errorData?.details ?? error.details) };
    if (Object.values(extracted).some(Boolean)) return extracted;
  }
  return { provider_error_code: null, provider_error_title: null, provider_error_message: null, provider_error_details: null };
}
function safeProviderError(body: unknown) { const diagnostic = extractProviderDiagnostics(body); return { errorCode: diagnostic.provider_error_code, message: diagnostic.provider_error_message }; }
export function formatProviderTimestamp(value: unknown) {
  const seconds = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  const date = Number.isSafeInteger(seconds) && seconds > 0 ? new Date(seconds * 1000) : null;
  if (!date || Number.isNaN(date.getTime())) return { utc: null, ist: null };
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? '';
  return { utc: date.toISOString().replace('.000Z', 'Z'), ist: `${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}:${part('second')} IST` };
}

const diagnosticFields = ['errors', 'status_description', 'description', 'reason', 'message', 'error', 'error_code', 'error_message', 'request_id', 'phone_number_id', 'recipient_id', 'mobile', 'timestamp', 'category'] as const;
export function failedReportDiagnostic(row: Record<string, unknown>, report: { recipient: string; status: unknown; type: string }) {
  const diagnostics = extractProviderDiagnostics(row);
  return { type: report.type, recipient: report.recipient, status: report.status, raw_keys: Object.keys(row).sort(), known_fields_present: Object.fromEntries(diagnosticFields.map(field => [field, Object.hasOwn(row, field)])), request_id_present: Object.hasOwn(row, 'request_id') && Boolean(row.request_id), timestamp_present: Object.hasOwn(row, 'timestamp') && Boolean(row.timestamp), errors_present: Object.hasOwn(row, 'errors'), errors_shape: valueShape(row.errors), request_id: sanitize(row.request_id, 255), phone_number_id: sanitize(row.phone_number_id, 255), category: sanitize(row.category, 200), status_description: sanitize(row.status_description), description: sanitize(row.description), reason: sanitize(row.reason), message: sanitize(row.message), error_code: sanitize(row.error_code, 100), error_message: sanitize(row.error_message), ...diagnostics };
}

export async function runWhatsAppReports(args: string[] = [], fetchImpl: typeof fetch = fetch, now = new Date()) {
  if (!env.FAST2SMS_API_KEY) throw new Error('FAST2SMS_API_KEY is required');
  const { from, to, failedOnly } = reportOptions(args, now); const url = new URL('https://www.fast2sms.com/dev/whatsapp_logs'); url.search = new URLSearchParams({ from, to }).toString();
  console.info(`Fast2SMS API key fingerprint: ${secretFingerprint(env.FAST2SMS_API_KEY)}`);
  const response = await fetchImpl(url, { headers: { Authorization: env.FAST2SMS_API_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  let body: unknown = null; try { body = await response.json(); } catch { /* safe compact output below */ }
  if (!response.ok) { const failure = safeProviderError(body); console.error('Fast2SMS reports request failed', { httpStatus: response.status, ...failure }); throw new Error(`Fast2SMS reports request failed with HTTP ${response.status}`); }
  const top = record(body); const rows = Array.isArray(top?.data) ? top!.data : Array.isArray(top?.whatsapp_logs) ? top!.whatsapp_logs : [];
  const entries = rows.filter((row): row is Record<string, unknown> => Boolean(record(row))).map(row => {
    const diagnostics = extractProviderDiagnostics(row); const timestamp = row.timestamp ?? row.created_at ?? null; const formatted = formatProviderTimestamp(timestamp); const type = typeof row.type === 'string' ? row.type : 'unknown';
    return { row, report: { type, event: type === 'status_update' ? 'outbound_delivery_report' : 'non_status_event', request_id: row.request_id ?? null, recipient: maskWhatsAppRecipient(row.recipient_id ?? row.mobile ?? row.recipient), status: row.status ?? 'UNKNOWN', timestamp, ...formatted, status_description: sanitize(row.status_description), ...diagnostics } };
  });
  const filtered = failedOnly ? entries.filter(({ report }) => report.type === 'status_update' && String(report.status).toLowerCase() === 'failed') : entries;
  for (const { row, report } of filtered) if (report.type === 'status_update' && String(report.status).toLowerCase() === 'failed') console.info('Fast2SMS failed report diagnostic', failedReportDiagnostic(row, report));
  const reports = filtered.map(entry => entry.report);
  const newest = reports.map(report => ({ report, seconds: typeof report.timestamp === 'number' ? report.timestamp : typeof report.timestamp === 'string' && /^\d+$/.test(report.timestamp) ? Number(report.timestamp) : NaN })).filter(item => Number.isSafeInteger(item.seconds) && item.seconds > 0).sort((left, right) => right.seconds - left.seconds)[0]?.report;
  console.log(reports); console.info('WhatsApp reports summary', { total: reports.length, newestTimestamp: newest?.timestamp ?? null, newestUtc: newest?.utc ?? null, newestIst: newest?.ist ?? null }); return reports;
}

if (process.argv[1]?.endsWith('whatsapp-reports.ts')) void runWhatsAppReports(process.argv.slice(2));
