import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { reportDateRange, runWhatsAppReports, validReportDate } from '../src/scripts/whatsapp-reports.js';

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
