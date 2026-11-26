import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody, isValidUuid } from '@/lib/validation';
import { updateQuantitySchema } from '@/lib/validations/cart.schema';
import { CartService, CartError } from '@/services/cart.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { itemId: string };
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  if (!isValidUuid(params.itemId)) {
    return apiError('INVALID_ID', 'Format ID item keranjang tidak valid', 400);
  }

  const validation = await validateBody(updateQuantitySchema, request);
  if (!validation.success) return validation.response;

  try {
    const cart = await CartService.updateQuantity(auth.user.userId, params.itemId, validation.data.quantity);
    return apiSuccess(cart);
  } catch (err) {
    if (err instanceof CartError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Update item quantity error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memperbarui kuantitas', 500);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  if (!isValidUuid(params.itemId)) {
    return apiError('INVALID_ID', 'Format ID item keranjang tidak valid', 400);
  }

  try {
    const cart = await CartService.removeItem(auth.user.userId, params.itemId);
    return apiSuccess(cart);
  } catch (err) {
    if (err instanceof CartError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Remove item error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal menghapus item dari keranjang', 500);
  }
}
