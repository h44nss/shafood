import { z } from 'zod';
import { isValidIndonesianPhone, normalizePhoneNumber } from '@/lib/phone';

export const registerCustomerSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter').max(120, 'Nama maksimal 120 karakter').trim(),
  email: z.string().email('Format email tidak valid').toLowerCase().trim(),
  password: z.string().min(8, 'Password minimal 8 karakter').max(100, 'Password maksimal 100 karakter'),
  phone: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), {
      message: 'Nomor HP tidak valid (gunakan nomor Indonesia, contoh: 081234567890)',
    })
    .transform((val) => normalizePhoneNumber(val)),
});

export type RegisterCustomerDTO = z.infer<typeof registerCustomerSchema>;

export const registerMerchantSchema = z.object({
  name: z.string().min(2, 'Nama toko minimal 2 karakter').max(120, 'Nama toko maksimal 120 karakter').trim(),
  email: z.string().email('Format email tidak valid').toLowerCase().trim(),
  password: z.string().min(8, 'Password minimal 8 karakter').max(100, 'Password maksimal 100 karakter'),
  ownerName: z.string().min(2, 'Nama pemilik minimal 2 karakter').max(120, 'Nama pemilik maksimal 120 karakter').trim(),
  phone: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), {
      message: 'Nomor HP tidak valid (gunakan nomor Indonesia, contoh: 081234567890)',
    })
    .transform((val) => normalizePhoneNumber(val)),
});

export type RegisterMerchantDTO = z.infer<typeof registerMerchantSchema>;

export const loginSchema = z.object({
  email: z.string().email('Format email tidak valid').toLowerCase().trim(),
  password: z.string().min(1, 'Password wajib diisi'),
});

export type LoginDTO = z.infer<typeof loginSchema>;
