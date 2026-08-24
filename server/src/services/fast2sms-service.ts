import { ApiError } from '../errors.js';

export type Fast2SmsResult = { providerStatus: string; providerMessageId: string | null };

export function createFast2SmsClient(apiKey: string | undefined, fetchImpl: typeof fetch = fetch) {
  return {
    async send(phone: string, message: string): Promise<Fast2SmsResult> {
      // Legacy compatibility shim only. Production notifications use whatsapp-service.
      // Keep the public shape for historical callers/tests, but never issue a QuickSMS request.
      void apiKey; void fetchImpl; void phone; void message;
      throw new ApiError(503, 'SMS_RETIRED', 'SMS delivery has been retired; use approved WhatsApp templates');
    }
  };
}
