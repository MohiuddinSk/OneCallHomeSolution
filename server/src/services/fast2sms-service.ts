import { ApiError } from '../errors.js';

const endpoint = 'https://www.fast2sms.com/dev/bulkV2';
type FetchLike = typeof fetch;
export type Fast2SmsResult = { providerStatus: string; providerMessageId: string | null };

function safeProviderResponse(body: unknown) {
  const redact = (value: unknown): unknown => {
    if (typeof value === 'string') return value.replace(/([a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:)[^\s@/]+@/gi, '$1[REDACTED]@').replace(/\b(bearer\s+|api[_-]?key\s*[=:]\s*|password\s*[=:]\s*|secret\s*[=:]\s*|token\s*[=:]\s*)\S+/gi, '$1[REDACTED]');
    if (Array.isArray(value)) return value.map(redact);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, /^(authorization|api[_-]?key|password|secret|token)$/i.test(key) ? '[REDACTED]' : redact(item)]));
    return value;
  };
  try { return JSON.stringify(redact(body)).slice(0, 2_000); } catch { return '[unserializable provider response]'; }
}

function providerErrorCode(body: unknown) {
  if (!body || typeof body !== 'object') return undefined;
  const value = ('code' in body && body.code) || ('error_code' in body && body.error_code) || ('errorCode' in body && body.errorCode);
  return typeof value === 'string' || typeof value === 'number' ? value : undefined;
}

function logProviderRejection(status: number, body: unknown) {
  if (process.env.SMS_DIAGNOSTICS !== 'true') return;
  console.error('Fast2SMS provider rejection', { status, body: safeProviderResponse(body), code: providerErrorCode(body) });
}

function quickSmsNumber(phone: string) {
  const digits = phone.replace(/\D/g, '');
  const number = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^\d{10}$/.test(number)) throw new ApiError(502, 'SMS_RECIPIENT_INVALID', 'The customer phone number cannot receive SMS');
  return number;
}

export function createFast2SmsClient(apiKey: string | undefined, fetchImpl: FetchLike = fetch) {
  return {
    async send(phone: string, message: string): Promise<Fast2SmsResult> {
      if (!apiKey) throw new ApiError(503, 'SMS_NOT_CONFIGURED', 'SMS delivery is not configured');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10_000);
      try {
        let response: Response;
        try {
          response = await fetchImpl(endpoint, { method: 'POST', headers: { Authorization: apiKey, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ route: 'q', numbers: quickSmsNumber(phone), message }), signal: controller.signal });
        } catch {
          throw new ApiError(502, 'SMS_NETWORK_FAILURE', 'SMS delivery could not be reached');
        }
        let body: unknown;
        try { body = await response.json(); } catch { if (!response.ok) { logProviderRejection(response.status, '[invalid response body]'); throw new ApiError(502, 'SMS_PROVIDER_FAILURE', 'SMS provider rejected the delivery request'); } throw new ApiError(502, 'SMS_PROVIDER_RESPONSE_INVALID', 'SMS provider returned an invalid response'); }
        if (!response.ok) { logProviderRejection(response.status, body); throw new ApiError(502, 'SMS_PROVIDER_FAILURE', 'SMS provider rejected the delivery request'); }
        if (!body || typeof body !== 'object' || !('return' in body) || typeof body.return !== 'boolean') throw new ApiError(502, 'SMS_PROVIDER_RESPONSE_INVALID', 'SMS provider returned an invalid response');
        if (!body.return) { logProviderRejection(response.status, body); throw new ApiError(502, 'SMS_PROVIDER_FAILURE', 'SMS provider rejected the delivery request'); }
        const requestId = 'request_id' in body && typeof body.request_id === 'string' ? body.request_id : null;
        return { providerStatus: 'ACCEPTED', providerMessageId: requestId };
      } finally { clearTimeout(timer); }
    }
  };
}
