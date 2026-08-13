import { ApiError } from '../errors.js';

const endpoint = 'https://www.fast2sms.com/dev/bulkV2';
type FetchLike = typeof fetch;
export type Fast2SmsResult = { providerStatus: string; providerMessageId: string | null };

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
        if (!response.ok) throw new ApiError(502, 'SMS_PROVIDER_FAILURE', 'SMS provider rejected the delivery request');
        let body: unknown;
        try { body = await response.json(); } catch { throw new ApiError(502, 'SMS_PROVIDER_RESPONSE_INVALID', 'SMS provider returned an invalid response'); }
        if (!body || typeof body !== 'object' || !('return' in body) || typeof body.return !== 'boolean') throw new ApiError(502, 'SMS_PROVIDER_RESPONSE_INVALID', 'SMS provider returned an invalid response');
        if (!body.return) throw new ApiError(502, 'SMS_PROVIDER_FAILURE', 'SMS provider rejected the delivery request');
        const requestId = 'request_id' in body && typeof body.request_id === 'string' ? body.request_id : null;
        return { providerStatus: 'ACCEPTED', providerMessageId: requestId };
      } finally { clearTimeout(timer); }
    }
  };
}
