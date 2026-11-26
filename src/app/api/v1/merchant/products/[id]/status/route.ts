import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody, isValidUuid } from '@/lib/validation';
import { updateProductStatusSchema } from '@/lib/validations/product.schema';
import { ProductService, ProductError } from '@/services/product.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  if (!isValidUuid(params.id)) {
    return apiError('INVALID_ID', 'Format ID produk tidak valid', 400);
  }

  const validation = await validateBody(updateProductStatusSchema, request);
  if (!validation.success) return validation.response;

  try {
    const product = await ProductService.updateProductStatus(auth.user.userId, params.id, validation.data);
    return apiSuccess(product);
  } catch (err) {
    if (err instanceof ProductError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Update product status error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
