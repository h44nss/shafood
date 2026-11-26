/**
 * Normalizes an Indonesian phone number to international format without '+' or spaces (e.g. 6281234567890).
 */
export function normalizePhoneNumber(rawPhone: string): string {
  let cleaned = rawPhone.replace(/\D/g, '');

  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }

  return cleaned;
}

export function isValidIndonesianPhone(rawPhone: string): boolean {
  const normalized = normalizePhoneNumber(rawPhone);
  // Indonesian phone numbers are usually 628xxxxxxxx (10 to 15 digits total)
  return /^628\d{8,12}$/.test(normalized);
}
