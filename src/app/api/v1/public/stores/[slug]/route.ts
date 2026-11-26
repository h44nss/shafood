import { NextRequest } from 'next/server';
import { MarketplaceService, MarketplaceError } from '@/services/marketplace.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { slug: string };
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const store = await MarketplaceService.getStoreBySlug(params.slug);
    return apiSuccess(store);
  } catch (err) {
    if (err instanceof MarketplaceError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Get store by slug error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
