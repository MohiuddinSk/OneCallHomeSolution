import { PUBLIC_BUSINESS_PHONE } from '@onecall/shared';

// This is the public primary business number displayed on the One Call Home
// Solution website. It is intentionally not a private operator number.
export const publicBusinessPhone = PUBLIC_BUSINESS_PHONE;

export function normalizeIndianWhatsAppNumber(value: string): string | null {
  const digits = value.trim().replace(/[\s+\-()]/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return null;
}
