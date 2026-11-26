import { NextRequest } from 'next/server';
import { isValidUuid } from '@/lib/validation';
import { MarketplaceService, MarketplaceError } from '@/services/marketplace.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  if (!isValidUuid(params.id)) {
    return apiError('INVALID_ID', 'Format ID produk tidak valid', 400);
  }
  try {
    const product = await MarketplaceService.getProductById(params.id);
    return apiSuccess(product);
  } catch (err) {
    if (err instanceof MarketplaceError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Get product error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
