import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { extractProviderDiagnostics, failedReportDiagnostic, formatProviderTimestamp, maskWhatsAppRecipient, reportDateRange, reportOptions, runWhatsAppReports, validReportDate } from '../src/scripts/whatsapp-reports.js';
import { secretFingerprint } from '../src/utils/secret-fingerprint.js';
import { auditTemplates, parseTemplateMetadata, runWhatsAppAudit, validatePayloadShape } from '../src/scripts/whatsapp-audit.js';
import { buildWhatsAppTemplatePayload } from '../src/services/whatsapp-service.js';

test('WhatsApp reports use Fast2SMS required from/to dates and validate short date ranges', async () => {
  assert.deepEqual(reportDateRange([], new Date('2026-08-28T12:00:00Z')), { from: '2026-08-28', to: '2026-08-28' });
  assert.deepEqual(reportDateRange(['2026-08-27', '2026-08-28']), { from: '2026-08-27', to: '2026-08-28' });
  assert.equal(validReportDate('2026-02-29'), false); assert.throws(() => reportDateRange(['2026-8-27', '2026-08-28'])); assert.throws(() => reportDateRange(['2026-08-28', '2026-08-27'])); assert.throws(() => reportDateRange(['2026-08-20', '2026-08-28']));
  let called = ''; await runWhatsAppReports([], async (input) => { called = String(input); return new Response(JSON.stringify({ data: [] }), { status: 200 }); }, new Date('2026-08-28T12:00:00Z'));
  const url = new URL(called); assert.equal(url.pathname, '/dev/whatsapp_logs'); assert.match(url.searchParams.get('from') ?? '', /^\d{4}-\d{2}-\d{2}$/); assert.equal(url.searchParams.get('from'), url.searchParams.get('to'));
});

test('root exposes WhatsApp operational wrappers', async () => {
  const pkg = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')) as { scripts: Record<string, string> };
  assert.equal(pkg.scripts['whatsapp:reports'], 'npm run whatsapp:reports --prefix server --');
  assert.equal(pkg.scripts['whatsapp:status'], 'npm run whatsapp:status --prefix server --');
  assert.equal(pkg.scripts['whatsapp:webhook:info'], 'npm run whatsapp:webhook:info --prefix server');
});

test('reports use recipient_id, preserve event type, mask recipients, and format Unix timestamps', async () => {
  const recipient = '919082058175';
  assert.equal(maskWhatsAppRecipient(recipient), '9190******75');
  assert.equal(maskWhatsAppRecipient('918208446526'), '9182******26');
  assert.equal(JSON.stringify(maskWhatsAppRecipient(recipient)).includes(recipient), false);
  const reports = await runWhatsAppReports([], async (_input, init) => {
    assert.equal(init?.method, undefined);
    return new Response(JSON.stringify({ data: [{ type: 'status_update', request_id: 'request-1', recipient_id: recipient, status: 'delivered', timestamp: 1787908025, errors: [{ code: 'NONE', message: 'none' }] }, { type: 'incoming_message', recipient_id: '918208446526', timestamp: 1787908024 }] }), { status: 200 });
  }, new Date('2026-08-28T12:00:00Z'));
  assert.equal(reports[0]?.type, 'status_update'); assert.equal(reports[0]?.event, 'outbound_delivery_report'); assert.equal(reports[0]?.recipient, '9190******75');
  assert.equal(reports[0]?.utc, '2026-08-28T09:07:05Z'); assert.equal(reports[0]?.ist, '2026-08-28 14:37:05 IST');
  assert.equal(reports[1]?.type, 'incoming_message'); assert.equal(reports[1]?.event, 'non_status_event'); assert.equal(reports[1]?.recipient, '9182******26');
  assert.deepEqual(formatProviderTimestamp('invalid'), { utc: null, ist: null });
});

test('API-key fingerprints are deterministic and never reveal the key', () => {
  const key = 'secret-fast2sms-key'; const fingerprint = secretFingerprint(key);
  assert.equal(fingerprint, secretFingerprint(key)); assert.match(fingerprint ?? '', /^[a-f0-9]{8}$/); assert.equal(fingerprint?.includes(key), false); assert.equal(secretFingerprint(undefined), null);
});

test('normalizes Fast2SMS errors objects, arrays, and missing diagnostics without exposing values from raw keys', () => {
  assert.deepEqual(extractProviderDiagnostics({ errors: { code: 'OBJECT_CODE', title: 'Object title', message: 'Object message', error_data: { details: 'Object details' } } }), { provider_error_code: 'OBJECT_CODE', provider_error_title: 'Object title', provider_error_message: 'Object message', provider_error_details: 'Object details' });
  assert.deepEqual(extractProviderDiagnostics({ errors: [{ code: 'ARRAY_CODE', title: 'Array title', details: 'Array details' }] }), { provider_error_code: 'ARRAY_CODE', provider_error_title: 'Array title', provider_error_message: null, provider_error_details: 'Array details' });
  assert.deepEqual(extractProviderDiagnostics({ errors: null }), { provider_error_code: null, provider_error_title: null, provider_error_message: null, provider_error_details: null });
  const diagnostic = failedReportDiagnostic({ type: 'status_update', status: 'failed', recipient_id: '919082058175', errors: { code: 'FAILED' }, status_description: 'Provider rejected it', request_id: '', timestamp: null }, { type: 'status_update', status: 'failed', recipient: '9190******75' });
  assert.deepEqual(diagnostic.raw_keys, ['errors', 'recipient_id', 'request_id', 'status', 'status_description', 'timestamp', 'type']);
  assert.equal(diagnostic.status_description, 'Provider rejected it'); assert.equal(diagnostic.errors_present, true); assert.equal(diagnostic.errors_shape, 'object'); assert.equal(diagnostic.request_id_present, false); assert.equal(diagnostic.timestamp_present, false);
  assert.equal(JSON.stringify(diagnostic).includes('919082058175'), false);
});

test('failed-only filtering is read-only and excludes non-failed or non-status events', async () => {
  assert.deepEqual(reportOptions(['--failed-only'], new Date('2026-08-28T12:00:00Z')), { from: '2026-08-28', to: '2026-08-28', failedOnly: true });
  const reports = await runWhatsAppReports(['--failed-only'], async (_input, init) => {
    assert.equal(init?.method, undefined);
    return new Response(JSON.stringify({ data: [{ type: 'status_update', status: 'failed', recipient_id: '919082058175' }, { type: 'status_update', status: 'delivered', recipient_id: '919082058175' }, { type: 'incoming_message', status: 'failed', recipient_id: '919082058175' }] }), { status: 200 });
  }, new Date('2026-08-28T12:00:00Z'));
  assert.equal(reports.length, 1); assert.equal(reports[0]?.status, 'failed'); assert.equal(reports[0]?.type, 'status_update');
});

test('template audit parses provider components and proves the current dynamic-button mismatch without sending', async () => {
  const types = [
    ['booking_received_customer', 6, true], ['new_booking_admin', 7, false], ['booking_confirmed_customer', 6, true],
    ['customer_counter_offer_admin', 5, false], ['admin_counter_offer_customer', 4, true], ['booking_completed_customer', 3, true]
  ] as const;
  const source = { data: types.map(([template_name, var_count, dynamic], index) => ({ template_name, message_id: String(29994 + index), template_id: `template-${index}`, phone_number_id: '1155361884336182', status: 'Approved', language: 'en', category: 'UTILITY', var_count, components: [{ type: 'BODY', text: Array.from({ length: var_count }, (_, item) => `{{${item + 1}}}`).join(' ') }, { type: 'BUTTONS', buttons: [{ type: 'URL', index: '0', url: dynamic ? 'https://example.test/#/track?orderId={{1}}' : 'https://example.test/admin' }] }] })) };
  const metadata = parseTemplateMetadata(source);
  assert.equal(metadata.length, 6); assert.equal(metadata[0]?.bodyVariables, 6); assert.equal(metadata[0]?.button, 'URL_DYNAMIC'); assert.equal(metadata[1]?.button, 'URL_STATIC');
  const audit = auditTemplates(metadata);
  assert.deepEqual(audit.map(item => item.failures), [[], [], [], [], [], []]);
  assert.equal(audit.find(item => item.template === 'new_booking_admin')?.generated?.buttonComponent, false);
  const malformed = buildWhatsAppTemplatePayload('booking_received_customer', { id: 'id', order_id: 'ORD123', customer_name: 'Customer', customer_phone: '919082058175', service_name: 'AC Service', original_price: '500', customer_offer: '450', counter_price: '475', accepted_price: '500', requested_date: '2026-08-30', requested_time: '09:00', confirmed_date: '2026-08-30', confirmed_time: '09:00' }, '919082058175')!;
  (malformed.template.components[0] as { parameters: Array<{ text?: string }> }).parameters[0]!.text = undefined;
  assert.ok(validatePayloadShape(malformed, metadata[0]).includes('body_parameter'));
  let method: string | undefined; const fetched = await runWhatsAppAudit(async (url, init) => { method = init?.method; assert.equal(new URL(String(url)).pathname, '/dev/dlt_manager/whatsapp'); return new Response(JSON.stringify(source), { status: 200 }); });
  assert.equal(method, undefined); assert.equal(fetched.length, 6);
});
