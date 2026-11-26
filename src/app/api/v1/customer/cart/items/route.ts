import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody } from '@/lib/validation';
import { addItemSchema } from '@/lib/validations/cart.schema';
import { CartService, CartError, CartStoreMismatchError } from '@/services/cart.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  const validation = await validateBody(addItemSchema, request);
  if (!validation.success) return validation.response;

  try {
    const cart = await CartService.addItem(auth.user.userId, validation.data);
    return apiSuccess(cart);
  } catch (err) {
    if (err instanceof CartStoreMismatchError) {
      return apiError(err.code, err.message, 409, [
        { field: 'currentStore', message: err.details.currentStore.name },
        { field: 'newStore', message: err.details.newStore.name },
        { field: 'currentStoreId', message: err.details.currentStore.id },
        { field: 'currentStoreName', message: err.details.currentStore.name },
        { field: 'newStoreId', message: err.details.newStore.id },
        { field: 'newStoreName', message: err.details.newStore.name },
      ]);
    }
    if (err instanceof CartError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Add cart item error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal menambahkan item ke keranjang', 500);
  }
}
