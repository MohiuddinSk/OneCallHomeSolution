import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { formatProviderTimestamp, maskWhatsAppRecipient, reportDateRange, runWhatsAppReports, validReportDate } from '../src/scripts/whatsapp-reports.js';
import { secretFingerprint } from '../src/utils/secret-fingerprint.js';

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
