import { NextRequest } from 'next/server';
import { MarketplaceService, MarketplaceError } from '@/services/marketplace.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get('city') || undefined;
  const district = searchParams.get('district') || undefined;

  try {
    const feed = await MarketplaceService.getHomeFeed(city, district);
    return apiSuccess(feed);
  } catch (err) {
    if (err instanceof MarketplaceError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Home feed error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memuat beranda', 500);
  }
}
