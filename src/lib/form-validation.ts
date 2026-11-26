import { isValidIndonesianPhone } from '@/lib/phone';
import { validateTemplate } from '@/lib/whatsapp-template';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmailField(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Email wajib diisi';
  if (!EMAIL_REGEX.test(trimmed)) return 'Format email tidak valid';
  return null;
}

export function validatePhoneField(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Nomor HP / WhatsApp wajib diisi';
  if (!isValidIndonesianPhone(trimmed)) {
    return 'Gunakan nomor Indonesia yang valid (contoh: 081234567890 atau 6281234567890)';
  }
  return null;
}

export function validateRequiredLength(
  value: string,
  label: string,
  min: number,
  max: number
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${label} wajib diisi`;
  if (trimmed.length < min) return `${label} minimal ${min} karakter`;
  if (trimmed.length > max) return `${label} maksimal ${max} karakter`;
  return null;
}

export function validateOptionalLength(
  value: string,
  label: string,
  max: number
): string | null {
  if (value.length > max) return `${label} maksimal ${max} karakter`;
  return null;
}

export function validatePasswordField(value: string, minLength = 8): string | null {
  if (!value) return 'Password wajib diisi';
  if (value.length < minLength) return `Password minimal ${minLength} karakter`;
  if (value.length > 100) return 'Password maksimal 100 karakter';
  return null;
}

export function validateOptionalPostalCode(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{5,10}$/.test(trimmed)) return 'Kode pos harus 5–10 digit angka';
  return null;
}

export function validateOptionalUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'URL harus diawali http:// atau https://';
    }
    return null;
  } catch {
    return 'Format URL tidak valid (contoh: https://...)';
  }
}

export function validatePriceField(value: string | number): string | null {
  const raw = String(value).trim();
  if (!raw) return 'Harga wajib diisi';
  const num = Number(raw);
  if (isNaN(num) || num <= 0) return 'Harga harus angka lebih dari 0';
  return null;
}

export function validateStockField(value: string | number): string | null {
  const raw = String(value).trim();
  if (raw === '') return 'Stok wajib diisi';
  const num = Number(raw);
  if (isNaN(num) || !Number.isInteger(num) || num < 0) {
    return 'Stok harus bilangan bulat minimal 0';
  }
  return null;
}

export function validateWhatsAppTemplateField(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Template pesan wajib diisi';
  if (trimmed.length < 10) return 'Template pesan minimal 10 karakter';
  if (trimmed.length > 2000) return 'Template pesan maksimal 2000 karakter';
  const check = validateTemplate(value);
  if (!check.valid) {
    return `Variabel tidak didukung: ${check.unknownVariables.join(', ')}`;
  }
  return null;
}
