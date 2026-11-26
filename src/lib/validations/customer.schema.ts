import { z } from 'zod';
import { isValidIndonesianPhone, normalizePhoneNumber } from '@/lib/phone';

export const updateCustomerProfileSchema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter').max(120).trim().optional(),
  phone: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), {
      message: 'Nomor HP tidak valid (contoh: 081234567890)',
    })
    .transform((val) => normalizePhoneNumber(val))
    .optional(),
});

export type UpdateCustomerProfileDTO = z.infer<typeof updateCustomerProfileSchema>;

export const upsertAddressSchema = z.object({
  recipientName: z.string().min(2, 'Nama penerima minimal 2 karakter').max(120).trim(),
  phone: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), {
      message: 'Nomor telepon tidak valid (contoh: 081234567890)',
    })
    .transform((val) => normalizePhoneNumber(val)),
  province: z.string().min(2, 'Provinsi wajib diisi').max(100).trim(),
  city: z.string().min(2, 'Kota/Kabupaten wajib diisi').max(100).trim(),
  district: z.string().min(2, 'Kecamatan wajib diisi').max(100).trim(),
  postalCode: z.string().max(10).optional().nullable(),
  addressDetail: z.string().min(5, 'Detail alamat minimal 5 karakter').max(500).trim(),
});

export type UpsertAddressDTO = z.infer<typeof upsertAddressSchema>;
