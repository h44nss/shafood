import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'PENDING'], {
    errorMap: () => ({ message: 'Status user harus ACTIVE, SUSPENDED, atau PENDING' }),
  }),
});

export type UpdateUserStatusDTO = z.infer<typeof updateUserStatusSchema>;

export const moderateStoreSchema = z.object({
  status: z.enum(['DRAFT', 'PUBLISHED', 'PAUSED', 'SUSPENDED'], {
    errorMap: () => ({ message: 'Status toko harus DRAFT, PUBLISHED, PAUSED, atau SUSPENDED' }),
  }),
  reason: z.string().max(500).optional(),
});

export type ModerateStoreDTO = z.infer<typeof moderateStoreSchema>;

export const createCategorySchema = z.object({
  name: z.string().min(2, 'Nama kategori minimal 2 karakter').max(100).trim(),
  description: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().default(0),
});

export type CreateCategoryDTO = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  description: z.string().max(500).optional().nullable(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export type UpdateCategoryDTO = z.infer<typeof updateCategorySchema>;
