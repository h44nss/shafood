import { NextRequest } from 'next/server';
import { isValidCoordinatePair, normalizeIndonesianRegionName } from '@/lib/geo';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface NominatimAddress {
  province?: string;
  state?: string;
  city?: string;
  town?: string;
  municipality?: string;
  county?: string;
  regency?: string;
  suburb?: string;
  city_district?: string;
  district?: string;
  village?: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');

  const lat = latParam !== null ? parseFloat(latParam) : NaN;
  const lng = lngParam !== null ? parseFloat(lngParam) : NaN;

  if (!isValidCoordinatePair(lat, lng)) {
    return apiError('INVALID_COORDINATES', 'Koordinat latitude/longitude tidak valid', 400);
  }

  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1&accept-language=id`;
    const res = await fetch(nominatimUrl, {
      headers: {
        'User-Agent': 'ShaFood-MVP/1.0 (https://shafood.local)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return apiSuccess({
        latitude: lat,
        longitude: lng,
        province: null,
        city: null,
        district: null,
        displayName: null,
      });
    }

    const data = await res.json();
    const addr: NominatimAddress = data?.address || {};

    const rawCity = addr.city || addr.town || addr.municipality || addr.county || addr.regency || '';
    const rawDistrict = addr.city_district || addr.district || addr.suburb || addr.village || '';
    const rawProvince = addr.state || addr.province || '';

    return apiSuccess({
      latitude: lat,
      longitude: lng,
      province: rawProvince || null,
      city: normalizeIndonesianRegionName(rawCity) || null,
      district: normalizeIndonesianRegionName(rawDistrict) || null,
      displayName: data?.display_name || null,
    });
  } catch {
    // Best-effort reverse geocoding: still return validated coordinates on network timeout
    return apiSuccess({
      latitude: lat,
      longitude: lng,
      province: null,
      city: null,
      district: null,
      displayName: null,
    });
  }
}
