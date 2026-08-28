import { env } from '../config/env.js';
import { buildWhatsAppTemplatePayload, type WhatsAppMessageType } from '../services/whatsapp-service.js';

const required: WhatsAppMessageType[] = ['booking_received_customer', 'new_booking_admin', 'booking_confirmed_customer', 'customer_counter_offer_admin', 'admin_counter_offer_customer', 'booking_completed_customer'];
type Row = Record<string, unknown>;
type ButtonKind = 'URL_DYNAMIC' | 'URL_STATIC' | 'STATIC' | 'NONE' | 'UNKNOWN';
export type TemplateMetadata = { template: string; messageId: string | null; templateId: string | null; phoneNumberId: string | null; status: string | null; language: string | null; category: string | null; varCount: number | null; bodyVariables: number | null; headerVariables: number | null; button: ButtonKind; buttonIndex: string | null; components: Array<{ type: string | null; buttonType: string | null; dynamic: boolean | null; variableCount: number | null }> };

function record(value: unknown): Row | null { return value && typeof value === 'object' && !Array.isArray(value) ? value as Row : null; }
function string(value: unknown) { return typeof value === 'string' || typeof value === 'number' ? String(value) : null; }
function number(value: unknown) { const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN; return Number.isInteger(parsed) && parsed >= 0 ? parsed : null; }
function parseJson(value: unknown): unknown { if (typeof value !== 'string') return value; try { return JSON.parse(value); } catch { return value; } }
function rowsIn(value: unknown): Row[] { if (Array.isArray(value)) return value.flatMap(rowsIn); const row = record(parseJson(value)); if (!row) return []; if (typeof (row.template_name ?? row.name) === 'string') return [row]; return Object.values(row).flatMap(rowsIn); }
function parts(row: Row) { const value = parseJson(row.components ?? row.component ?? row.template_components); return Array.isArray(value) ? value.flatMap(item => record(item) ? [item] : []) : []; }
function placeholderCount(value: unknown) { return typeof value === 'string' ? (value.match(/\{\{\s*\d+\s*\}\}/g) ?? []).length : 0; }
function metadata(row: Row): TemplateMetadata {
  const components = parts(row); const body = components.find(component => string(component.type)?.toLowerCase() === 'body');
  const buttonContainer = components.find(component => ['button', 'buttons'].includes(string(component.type)?.toLowerCase() ?? ''));
  const buttons: Row[] = Array.isArray(buttonContainer?.buttons) ? (buttonContainer!.buttons as unknown[]).map((item: unknown) => record(item)).filter((item: Row | null): item is Row => Boolean(item)) : components.filter(component => string(component.type)?.toLowerCase() === 'button');
  const urlButton = buttons.find((button: Row) => ['url', 'button'].includes(string(button.type)?.toLowerCase() ?? '') && (string(button.sub_type)?.toLowerCase() === 'url' || string(button.type)?.toLowerCase() === 'url'));
  const buttonText = string(urlButton?.url ?? urlButton?.text ?? urlButton?.example);
  const dynamic = urlButton ? placeholderCount(buttonText) > 0 || Boolean(urlButton?.dynamic) : false;
  const header = components.find(component => string(component.type)?.toLowerCase() === 'header'); const bodyVariables = number(row.var_count) ?? (body ? placeholderCount(string(body.text ?? body.body ?? body.content)) : null); const headerVariables = header ? placeholderCount(string(header.text ?? header.header ?? header.content)) : null;
  return { template: string(row.template_name ?? row.name) ?? '', messageId: string(row.message_id), templateId: string(row.template_id), phoneNumberId: string(row.phone_number_id), status: string(row.status), language: string(row.language), category: string(row.category), varCount: number(row.var_count), bodyVariables, headerVariables, button: !urlButton ? (buttons.length ? 'STATIC' : 'NONE') : dynamic ? 'URL_DYNAMIC' : 'URL_STATIC', buttonIndex: string(urlButton?.index ?? 0), components: components.map(component => ({ type: string(component.type), buttonType: string(component.sub_type ?? component.type), dynamic: ['button', 'buttons'].includes(string(component.type)?.toLowerCase() ?? '') ? dynamic : null, variableCount: ['body', 'header'].includes(string(component.type)?.toLowerCase() ?? '') ? placeholderCount(string(component.text ?? component.body ?? component.header ?? component.content)) : null })) };
}

export function parseTemplateMetadata(body: unknown) { return rowsIn(body).map(metadata); }
function payloadBooking() { return { id: 'audit-booking', order_id: 'ORD123', customer_name: 'Customer', customer_phone: '919082058175', service_name: 'AC Service', original_price: '500', customer_offer: '450', counter_price: '475', accepted_price: '500', requested_date: '2026-08-30', requested_time: '09:00', confirmed_date: '2026-08-30', confirmed_time: '09:00' }; }
type Payload = NonNullable<ReturnType<typeof buildWhatsAppTemplatePayload>>;
function component(payload: Payload, type: string) { return payload.template.components.find(item => item.type === type); }
export function validatePayloadShape(payload: Payload | null, approved: TemplateMetadata | undefined) {
  const failures: string[] = [];
  if (!payload) return ['payload_missing']; if (payload.messaging_product !== 'whatsapp') failures.push('messaging_product'); if (payload.recipient_type !== 'individual') failures.push('recipient_type'); if (!/^91\d{10}$/.test(payload.to)) failures.push('recipient'); if (payload.type !== 'template') failures.push('type'); if (!payload.template.name) failures.push('template_name'); if (!payload.template.language.code) failures.push('language');
  const body = component(payload, 'body'); const parameters = Array.isArray(body?.parameters) ? body.parameters as Array<Row> : [];
  if (!body) failures.push('body_missing'); if (approved?.bodyVariables !== null && approved?.bodyVariables !== undefined && parameters.length !== approved.bodyVariables) failures.push('body_count'); if (parameters.some(parameter => parameter.type !== 'text' || typeof parameter.text !== 'string' || !parameter.text)) failures.push('body_parameter');
  const button = component(payload, 'button');
  const header = component(payload, 'header'); if (approved?.headerVariables && !header) failures.push('header_missing');
  if (approved?.button === 'URL_DYNAMIC') { if (!button || button.sub_type !== 'url' || button.index !== '0') failures.push('dynamic_button'); const parameter = Array.isArray(button?.parameters) ? button.parameters[0] as Row | undefined : undefined; if (parameter?.type !== 'payload' || typeof parameter.payload !== 'string' || !parameter.payload) failures.push('dynamic_button_parameter'); }
  if (approved && approved.button !== 'URL_DYNAMIC' && button) failures.push('unexpected_button');
  return failures;
}
export function auditTemplates(approved: TemplateMetadata[]) {
  return required.map(type => { const payload = buildWhatsAppTemplatePayload(type, payloadBooking(), '919082058175'); const definition = approved.find(item => item.template === type); const body = payload ? component(payload, 'body') : undefined; const button = payload ? component(payload, 'button') : undefined; const parameters = Array.isArray(body?.parameters) ? body.parameters as Array<Row> : []; const buttonParameter = Array.isArray(button?.parameters) ? button.parameters[0] as Row | undefined : undefined; const failures = validatePayloadShape(payload, definition); return { template: type, approved: definition ? { language: definition.language, bodyVariables: definition.bodyVariables, headerVariables: definition.headerVariables, button: definition.button, buttonIndex: definition.buttonIndex, status: definition.status, phoneNumberId: definition.phoneNumberId, messageId: definition.messageId, templateId: definition.templateId, category: definition.category, components: definition.components } : null, generated: payload ? { language: payload.template.language.code, bodyParameters: parameters.length, bodyParameterTypes: parameters.map(parameter => parameter.type), buttonComponent: Boolean(button), buttonSubtype: string(button?.sub_type), buttonIndex: string(button?.index), buttonParameterType: string(buttonParameter?.type) } : null, result: failures.length ? 'MISMATCH' : 'MATCH', failures }; });
}

export async function runWhatsAppAudit(fetchImpl: typeof fetch = fetch) {
  if (!env.FAST2SMS_API_KEY || !env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID) throw new Error('Fast2SMS WhatsApp configuration is required');
  const url = new URL('https://www.fast2sms.com/dev/dlt_manager/whatsapp'); url.search = new URLSearchParams({ type: 'template', phone_number_id: env.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID }).toString();
  const response = await fetchImpl(url, { headers: { Authorization: env.FAST2SMS_API_KEY, accept: 'application/json' }, signal: AbortSignal.timeout(10_000) }); let body: unknown = null; try { body = await response.json(); } catch { /* error is surfaced below */ }
  if (!response.ok) throw new Error(`Fast2SMS template audit failed (${response.status})`);
  const metadata = parseTemplateMetadata(body); const audit = auditTemplates(metadata); console.log(JSON.stringify(audit, null, 2)); return audit;
}

if (process.argv[1]?.endsWith('whatsapp-audit.ts')) void runWhatsAppAudit();
