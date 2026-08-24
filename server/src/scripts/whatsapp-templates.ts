import { env } from '../config/env.js';

const required = ['booking_received_customer', 'new_booking_admin', 'booking_confirmed_customer', 'customer_counter_offer_admin', 'admin_counter_offer_customer', 'booking_completed_customer'];
type Template = Record<string, unknown>;
function templatesIn(value: unknown): Template[] {
  if (Array.isArray(value)) return value.flatMap(templatesIn);
  if (!value || typeof value !== 'object') return [];
  const row = value as Template;
  if (typeof (row.template_name ?? row.name) === 'string') return [row];
  return Object.values(row).flatMap(templatesIn);
}
function string(value: unknown) { return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined; }
async function main() {
  if (!env.FAST2SMS_API_KEY) throw new Error('FAST2SMS_API_KEY is required');
  const response = await fetch('https://www.fast2sms.com/dev/dlt_manager/whatsapp?type=template', { headers: { Authorization: env.FAST2SMS_API_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  let body: unknown; try { body = await response.json(); } catch { throw new Error(`Fast2SMS template lookup returned invalid JSON (${response.status})`); }
  if (!response.ok) throw new Error(`Fast2SMS template lookup failed (${response.status})`);
  const templates = templatesIn(body).map(row => ({ template_name: string(row.template_name ?? row.name), status: string(row.status), category: string(row.category), language: string(row.language), phone_number_id: string(row.phone_number_id), message_id: string(row.message_id), template_id: string(row.template_id) }));
  for (const template of templates) console.log(JSON.stringify(template));
  const found = required.filter(name => templates.some(template => template.template_name === name));
  const approved = found.length === required.length && found.every(name => templates.some(template => template.template_name === name && template.status?.toLowerCase() === 'approved'));
  const phoneNumberId = templates.map(template => template.phone_number_id).find(Boolean) ?? 'not reported';
  const language = templates.filter(template => required.includes(template.template_name ?? '')).map(template => template.language).find(Boolean) ?? 'not reported';
  console.log(`Required templates found: ${found.length}/${required.length}`);
  console.log(`All required templates approved: ${approved ? 'YES' : 'NO'}`);
  console.log(`Phone Number ID: ${phoneNumberId}`);
  console.log(`Template language: ${language}`);
}
void main();
