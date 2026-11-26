import { z } from 'zod';
import { isValidIndonesianPhone, normalizePhoneNumber } from '@/lib/phone';
import { validateTemplate } from '@/lib/whatsapp-template';

export const createStoreSchema = z.object({
  name: z.string().min(2, 'Nama toko minimal 2 karakter').max(150, 'Nama toko maksimal 150 karakter').trim(),
  description: z.string().max(1000, 'Deskripsi maksimal 1000 karakter').optional().nullable(),
  province: z.string().min(2, 'Provinsi wajib diisi').max(100).trim(),
  city: z.string().min(2, 'Kota/Kabupaten wajib diisi').max(100).trim(),
  district: z.string().min(2, 'Kecamatan wajib diisi').max(100).trim(),
  fullAddress: z.string().min(5, 'Alamat lengkap minimal 5 karakter').max(500).trim(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  whatsappNumber: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), {
      message: 'Nomor WhatsApp tidak valid (contoh: 081234567890)',
    })
    .transform((val) => normalizePhoneNumber(val))
    .optional(),
});

export type CreateStoreDTO = z.infer<typeof createStoreSchema>;

export const updateStoreSchema = z.object({
  name: z.string().min(2, 'Nama toko minimal 2 karakter').max(150).trim().optional(),
  description: z.string().max(1000).optional().nullable(),
  province: z.string().min(2).max(100).trim().optional(),
  city: z.string().min(2).max(100).trim().optional(),
  district: z.string().min(2).max(100).trim().optional(),
  fullAddress: z.string().min(5).max(500).trim().optional(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
});

export type UpdateStoreDTO = z.infer<typeof updateStoreSchema>;

export const updateStoreStatusSchema = z.object({
  status: z.enum(['DRAFT', 'PUBLISHED', 'PAUSED'], {
    errorMap: () => ({ message: 'Status harus DRAFT, PUBLISHED, atau PAUSED' }),
  }),
});

export type UpdateStoreStatusDTO = z.infer<typeof updateStoreStatusSchema>;

export const updateWhatsAppSettingSchema = z.object({
  whatsappNumber: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), {
      message: 'Nomor WhatsApp tidak valid (contoh: 081234567890)',
    })
    .transform((val) => normalizePhoneNumber(val)),
  messageTemplate: z
    .string()
    .min(10, 'Template pesan minimal 10 karakter')
    .max(2000, 'Template pesan maksimal 2000 karakter')
    .refine((val) => validateTemplate(val).valid, {
      message: 'Template mengandung variabel yang tidak didukung',
    }),
});

export type UpdateWhatsAppSettingDTO = z.infer<typeof updateWhatsAppSettingSchema>;

export const updateMerchantProfileSchema = z.object({
  name: z.string().min(2, 'Nama akun/usaha minimal 2 karakter').max(120, 'Nama maksimal 120 karakter').trim().optional(),
  ownerName: z.string().min(2, 'Nama pemilik minimal 2 karakter').max(120, 'Nama pemilik maksimal 120 karakter').trim().optional(),
  phone: z
    .string()
    .trim()
    .refine((val) => isValidIndonesianPhone(val), {
      message: 'Nomor HP tidak valid (contoh: 081234567890)',
    })
    .transform((val) => normalizePhoneNumber(val))
    .optional(),
});

export type UpdateMerchantProfileDTO = z.infer<typeof updateMerchantProfileSchema>;
