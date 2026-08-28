import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveWhatsAppConfig } from '../src/config/env.js';

const base = (overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => ({
  NODE_ENV: 'test', DB_DIALECT: 'postgres', DATABASE_URL: 'https://test.invalid',
  CORS_ORIGIN: 'http://localhost:5173', SESSION_SECRET: 'test-session-secret-only-not-for-production-1234567890',
  WHATSAPP_TEMPLATE_LANGUAGE: 'en', ...overrides
});

const production = (overrides: NodeJS.ProcessEnv = {}) => base({
  NODE_ENV: 'production', DB_DIALECT: 'mysql', DB_HOST: 'db.invalid', DB_PORT: '3306', DB_NAME: 'onecall',
  DB_USER: 'onecall', DB_PASSWORD: 'not-a-real-password', FAST2SMS_API_KEY: 'test-key', ...overrides
});

test('original WhatsApp environment values override aliases and fallbacks', () => {
  const config = resolveWhatsAppConfig(base({ WHATSAPP_ENABLED: 'true', OC_WA_ENABLED: 'false', FAST2SMS_WHATSAPP_PHONE_NUMBER_ID: 'original-id', OC_WA_PHONE_ID: 'alias-id', WHATSAPP_ADMIN_NUMBER: '+91 98765 43210', OC_WA_ADMIN_NUMBER: '+91 87654 32109' }));
  assert.equal(config.WHATSAPP_ENABLED, 'true'); assert.equal(config.WHATSAPP_ENABLED_SOURCE, 'environment');
  assert.equal(config.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID, 'original-id'); assert.equal(config.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID_SOURCE, 'environment');
  assert.equal(config.WHATSAPP_ADMIN_NUMBER, '919876543210'); assert.equal(config.WHATSAPP_ADMIN_NUMBER_SOURCE, 'environment');
});

test('OC_WA aliases resolve when original values are absent', () => {
  const config = resolveWhatsAppConfig(base({ OC_WA_ENABLED: 'true', OC_WA_PHONE_ID: 'alias-id', OC_WA_ADMIN_NUMBER: '8446570223' }));
  assert.equal(config.WHATSAPP_ENABLED, 'true'); assert.equal(config.WHATSAPP_ENABLED_SOURCE, 'alias');
  assert.equal(config.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID, 'alias-id'); assert.equal(config.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID_SOURCE, 'alias');
  assert.equal(config.WHATSAPP_ADMIN_NUMBER, '918446570223'); assert.equal(config.WHATSAPP_ADMIN_NUMBER_SOURCE, 'alias');
});

test('uses verified phone ID and public business phone fallbacks', () => {
  const config = resolveWhatsAppConfig(base());
  assert.equal(config.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID, '1155361884336182');
  assert.equal(config.FAST2SMS_WHATSAPP_PHONE_NUMBER_ID_SOURCE, 'application-fallback');
  assert.equal(config.WHATSAPP_ADMIN_NUMBER, '918446570223');
  assert.equal(config.WHATSAPP_ADMIN_NUMBER_SOURCE, 'business-config');
});

test('test and development never auto-enable WhatsApp', () => {
  for (const nodeEnv of ['test', 'development'] as const) {
    const config = resolveWhatsAppConfig(base({ NODE_ENV: nodeEnv, DB_DIALECT: 'mysql', DB_HOST: 'db.invalid', DB_PORT: '3306', DB_NAME: 'onecall', DB_USER: 'onecall', DB_PASSWORD: 'not-a-real-password', FAST2SMS_API_KEY: 'test-key' }));
    assert.equal(config.WHATSAPP_ENABLED, 'false'); assert.equal(config.WHATSAPP_ENABLED_SOURCE, 'missing');
  }
});

test('complete production MySQL configuration enables the controlled fallback', () => {
  const config = resolveWhatsAppConfig(production());
  assert.equal(config.WHATSAPP_ENABLED, 'true'); assert.equal(config.WHATSAPP_ENABLED_SOURCE, 'production-fallback');
});

test('missing API key or admin number prevents production fallback enablement', () => {
  assert.equal(resolveWhatsAppConfig(production({ FAST2SMS_API_KEY: undefined })).WHATSAPP_ENABLED, 'false');
  assert.equal(resolveWhatsAppConfig(production(), null).WHATSAPP_ENABLED, 'false');
});

test('OC_WA_DISABLED=true overrides explicit and fallback configuration', () => {
  const config = resolveWhatsAppConfig(production({ WHATSAPP_ENABLED: 'true', OC_WA_DISABLED: 'true' }));
  assert.equal(config.WHATSAPP_ENABLED, 'false'); assert.equal(config.WHATSAPP_ENABLED_SOURCE, 'disabled');
});
