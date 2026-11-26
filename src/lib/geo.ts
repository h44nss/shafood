export const DEFAULT_REACH_RADIUS_KM = 10;

/**
 * Checks whether a latitude/longitude pair represents valid finite Earth coordinates.
 */
export function isValidCoordinatePair(lat?: number | null, lng?: number | null): boolean {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return false;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return false;
  }
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Calculates great-circle distance in kilometers between two coordinates using the Haversine formula.
 * Returns distance rounded to 1 decimal place.
 */
export function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const EARTH_RADIUS_KM = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

/**
 * Cleans common Indonesian administrative prefixes so reverse-geocoded names match store records.
 */
export function normalizeIndonesianRegionName(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/^(Kota Administrasi|Kota|Kabupaten|Kab\.|Kecamatan|Kec\.)\s+/i, '')
    .trim();
}
