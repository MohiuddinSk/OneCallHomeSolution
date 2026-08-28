import { PUBLIC_BUSINESS_PHONE, normalizeIndianMobile, toWhatsAppIndianNumber } from '@onecall/shared';

// This is the public primary business number displayed on the One Call Home
// Solution website. It is intentionally not a private operator number.
export const publicBusinessPhone = PUBLIC_BUSINESS_PHONE;
// Dedicated recipient for internal WhatsApp notifications. This is not the WABA sender.
export const adminWhatsappPhone = '8208446526';

export function normalizeIndianWhatsAppNumber(value: string): string | null {
  return toWhatsAppIndianNumber(value);
}

export { normalizeIndianMobile };
