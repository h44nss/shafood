import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(2, 'Nama produk minimal 2 karakter').max(180, 'Nama produk maksimal 180 karakter').trim(),
  description: z.string().max(2000, 'Deskripsi maksimal 2000 karakter').optional().nullable(),
  categoryId: z.string().uuid('Kategori tidak valid'),
  price: z
    .union([z.string(), z.number()])
    .transform((val) => String(val))
    .refine((val) => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    }, { message: 'Harga harus lebih besar dari 0' }),
  stock: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === 'string' ? parseInt(val, 10) : val))
    .refine((val) => !isNaN(val) && val >= 0, { message: 'Stok tidak boleh negatif' })
    .default(0),
  imageUrl: z.string().url('Format URL gambar tidak valid').optional().nullable().or(z.literal('')),
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'OUT_OF_STOCK']).default('ACTIVE'),
});

export type CreateProductDTO = z.infer<typeof createProductSchema>;

export const updateProductSchema = z.object({
  name: z.string().min(2).max(180).trim().optional(),
  description: z.string().max(2000).optional().nullable(),
  categoryId: z.string().uuid().optional(),
  price: z
    .union([z.string(), z.number()])
    .transform((val) => String(val))
    .refine((val) => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0;
    }, { message: 'Harga harus lebih besar dari 0' })
    .optional(),
  stock: z
    .union([z.string(), z.number()])
    .transform((val) => (typeof val === 'string' ? parseInt(val, 10) : val))
    .refine((val) => !isNaN(val) && val >= 0, { message: 'Stok tidak boleh negatif' })
    .optional(),
  imageUrl: z.string().url().optional().nullable().or(z.literal('')),
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'OUT_OF_STOCK']).optional(),
});

export type UpdateProductDTO = z.infer<typeof updateProductSchema>;

export const updateProductStatusSchema = z.object({
  status: z.enum(['DRAFT', 'ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'], {
    errorMap: () => ({ message: 'Status produk harus DRAFT, ACTIVE, INACTIVE, atau OUT_OF_STOCK' }),
  }),
});

export type UpdateProductStatusDTO = z.infer<typeof updateProductStatusSchema>;
