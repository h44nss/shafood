import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody } from '@/lib/validation';
import { createProductSchema } from '@/lib/validations/product.schema';
import { ProductService, ProductError } from '@/services/product.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  const validation = await validateBody(createProductSchema, request);
  if (!validation.success) return validation.response;

  try {
    const product = await ProductService.createProduct(auth.user.userId, validation.data);
    return apiSuccess(product, undefined, 201);
  } catch (err) {
    if (err instanceof ProductError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Create product error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const search = searchParams.get('search') || undefined;
  const status = searchParams.get('status') || undefined;
  const categoryId = searchParams.get('categoryId') || undefined;

  try {
    const result = await ProductService.listMerchantProducts(auth.user.userId, {
      page,
      limit,
      search,
      status,
      categoryId,
    });
    return apiSuccess(result.items, result.meta);
  } catch (err) {
    if (err instanceof ProductError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('List products error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
