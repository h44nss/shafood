import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { CartService, CartError } from '@/services/cart.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const cart = await CartService.getCart(auth.user.userId);
    return apiSuccess(cart);
  } catch (err) {
    if (err instanceof CartError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Get cart error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memuat keranjang', 500);
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const result = await CartService.clearCart(auth.user.userId);
    return apiSuccess(result);
  } catch (err) {
    if (err instanceof CartError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Clear cart error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal mengosongkan keranjang', 500);
  }
}
