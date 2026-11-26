import { z } from 'zod';

export const addItemSchema = z.object({
  productId: z.string().uuid('Product ID tidak valid'),
  quantity: z
    .number()
    .int('Kuantitas harus berupa bilangan bulat')
    .min(1, 'Kuantitas minimal 1')
    .default(1),
  replace: z.boolean().optional().default(false),
});

export type AddItemDTO = z.infer<typeof addItemSchema>;

export const updateQuantitySchema = z.object({
  quantity: z
    .number()
    .int('Kuantitas harus berupa bilangan bulat')
    .min(1, 'Kuantitas minimal 1'),
});

export type UpdateQuantityDTO = z.infer<typeof updateQuantitySchema>;
