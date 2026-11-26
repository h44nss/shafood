import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { OrderService, OrderError } from '@/services/order.service';
import { CustomerError } from '@/services/customer.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const orderIntent = await OrderService.checkoutCart(auth.user.userId);
    return apiSuccess(orderIntent, undefined, 201);
  } catch (err) {
    if (err instanceof OrderError || err instanceof CustomerError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Checkout cart error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memproses checkout pesanan', 500);
  }
}

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const orders = await OrderService.listCustomerOrders(auth.user.userId);
    return apiSuccess(orders);
  } catch (err) {
    if (err instanceof OrderError || err instanceof CustomerError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('List customer orders error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memuat riwayat pesanan', 500);
  }
}
