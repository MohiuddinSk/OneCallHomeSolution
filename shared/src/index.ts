/** Shared, non-secret types and constants belong in this package. */
export const PUBLIC_BUSINESS_PHONE = '+91 84465 70223';
export const PUBLIC_BUSINESS_PHONE_DISPLAY = '84465 70223';

/** Returns the canonical ten-digit Indian mobile number, or null when invalid. */
export function normalizeIndianMobile(value: string): string | null {
  const trimmed = value.trim();
  // Only presentation separators are accepted; arbitrary characters are never discarded.
  if (!/^\+?[\d\s()-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/[\s()\-+]/g, '');
  const canonical = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(canonical) ? canonical : null;
}

export function toWhatsAppIndianNumber(value: string): string | null {
  const canonical = normalizeIndianMobile(value);
  return canonical ? `91${canonical}` : null;
}
export type StructuredAddress = { houseUnit: string; buildingStreet: string; areaLocality: string; landmark?: string; city: string };
const normalise = (value: string) => value.trim().replace(/\s+/gu, ' ');
const hasAlphaNumeric = (value: string) => /[\p{L}\p{N}]/u.test(value);
const isRepeatedJunk = (value: string) => { const compact = value.replace(/[^\p{L}\p{N}]/gu, '').toLocaleLowerCase(); return !compact || /^(.)\1{5,}$/u.test(compact) || /^(.{1,4})\1{2,}$/u.test(compact); };
const validCharacters = (value: string, pattern: RegExp) => pattern.test(value) && hasAlphaNumeric(value) && !isRepeatedJunk(value);
export function validateStructuredAddress(input: StructuredAddress) {
  const value = { houseUnit: normalise(input.houseUnit), buildingStreet: normalise(input.buildingStreet), areaLocality: normalise(input.areaLocality), landmark: normalise(input.landmark ?? ''), city: normalise(input.city) };
  const errors: Partial<Record<keyof StructuredAddress, string>> = {};
  if (!value.houseUnit) errors.houseUnit = 'Enter your house, flat or shop number.'; else if (value.houseUnit.length > 60 || !validCharacters(value.houseUnit, /^[\p{L}\p{N} /.,#()'-]+$/u)) errors.houseUnit = 'Please enter a valid address.';
  if (!value.buildingStreet || value.buildingStreet.length < 3 || value.buildingStreet.length > 120 || !validCharacters(value.buildingStreet, /^[\p{L}\p{N} /.,#()'-]+$/u)) errors.buildingStreet = 'Enter a valid building, street or road.';
  if (!value.areaLocality || value.areaLocality.length < 2 || value.areaLocality.length > 80 || !validCharacters(value.areaLocality, /^[\p{L}\p{N} .'-]+$/u)) errors.areaLocality = 'Enter your area or locality.';
  if (value.landmark && (value.landmark.length < 3 || value.landmark.length > 120 || !validCharacters(value.landmark, /^[\p{L}\p{N} /.,#()'-]+$/u))) errors.landmark = 'Please enter a valid address.';
  if (!value.city || value.city.length < 2 || value.city.length > 60 || !/[\p{L}]/u.test(value.city) || !validCharacters(value.city, /^[\p{L} .'-]+$/u)) errors.city = 'Enter a valid city name.';
  return { value, errors, valid: Object.keys(errors).length === 0 };
}
export function formatStructuredAddress(input: StructuredAddress) { const checked = validateStructuredAddress(input); return [checked.value.houseUnit, checked.value.buildingStreet, checked.value.areaLocality, checked.value.landmark, checked.value.city].filter(Boolean).join(', '); }
