import { NextRequest } from 'next/server';
import { MarketplaceService, MarketplaceError } from '@/services/marketplace.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') || undefined;
  const categoryId = searchParams.get('categoryId') || undefined;
  const city = searchParams.get('city') || undefined;
  const district = searchParams.get('district') || undefined;
  const latRaw = searchParams.get('lat');
  const lngRaw = searchParams.get('lng');
  const radiusRaw = searchParams.get('radiusKm');
  const lat = latRaw !== null ? parseFloat(latRaw) : undefined;
  const lng = lngRaw !== null ? parseFloat(lngRaw) : undefined;
  const radiusKm = radiusRaw !== null ? parseFloat(radiusRaw) : undefined;
  const sortParam = searchParams.get('sortBy');
  const nearbyOnly = searchParams.get('nearbyOnly') === 'true';
  const sortBy =
    sortParam === 'price_asc' || sortParam === 'price_desc' || sortParam === 'newest'
      ? sortParam
      : 'location';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);

  try {
    const result = await MarketplaceService.searchProducts({
      q,
      categoryId,
      city,
      district,
      lat,
      lng,
      radiusKm,
      nearbyOnly,
      sortBy,
      page,
      limit,
    });
    return apiSuccess(result.items, result.meta);
  } catch (err) {
    if (err instanceof MarketplaceError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Search products error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal mencari produk', 500);
  }
}
