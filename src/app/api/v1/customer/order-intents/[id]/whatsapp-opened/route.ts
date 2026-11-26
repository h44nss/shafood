import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { isValidUuid } from '@/lib/validation';
import { OrderService, OrderError } from '@/services/order.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  if (!isValidUuid(params.id)) {
    return apiError('INVALID_ID', 'Format ID pesanan tidak valid', 400);
  }

  try {
    const result = await OrderService.recordWhatsAppOpened(auth.user.userId, params.id);
    return apiSuccess(result);
  } catch (err) {
    if (err instanceof OrderError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Record whatsapp opened error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
