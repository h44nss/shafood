import { prisma } from '@/lib/prisma';
import { CategoryService } from '@/services/category.service';
import {
  calculateHaversineKm,
  DEFAULT_REACH_RADIUS_KM,
  isValidCoordinatePair,
  normalizeIndonesianRegionName,
} from '@/lib/geo';
import { Prisma } from '@prisma/client';

export interface LocationRankingCriteria {
  city?: string;
  district?: string;
}

export class MarketplaceService {
  /**
   * Calculates the location ranking tier for a store:
   * Tier 1: Exact district AND city match (or district match if city omitted)
   * Tier 2: Same city match
   * Tier 3: Other active published stores
   */
  static calculateLocationTier(
    storeCity: string,
    storeDistrict: string,
    targetCity?: string,
    targetDistrict?: string
  ): { tier: number; label: string } {
    const sCity = normalizeIndonesianRegionName(storeCity).toLowerCase();
    const sDistrict = normalizeIndonesianRegionName(storeDistrict).toLowerCase();
    const tCity = normalizeIndonesianRegionName(targetCity).toLowerCase();
    const tDistrict = normalizeIndonesianRegionName(targetDistrict).toLowerCase();

    if (!tCity && !tDistrict) {
      return { tier: 3, label: 'Toko UMKM' };
    }

    if (!tCity && tDistrict) {
      if (sDistrict === tDistrict) {
        return { tier: 1, label: 'Di Kecamatan Anda' };
      }
      return { tier: 3, label: 'Luar Daerah' };
    }

    if (tDistrict && sCity === tCity && sDistrict === tDistrict) {
      return { tier: 1, label: 'Di Kecamatan Anda' };
    }

    if (sCity === tCity) {
      return { tier: 2, label: 'Satu Kota' };
    }

    return { tier: 3, label: 'Luar Kota' };
  }

  /**
   * Determines whether a ranked store/product passes strict nearby filtering
   * when the buyer has actively selected a location and/or GPS radius.
   */
  static isWithinNearbyFilter(
    proximity: { tier: number; withinReach: boolean | null },
    criteria: { city?: string; district?: string; lat?: number; lng?: number }
  ): boolean {
    const hasGps = isValidCoordinatePair(criteria.lat, criteria.lng);
    const hasCity = Boolean(criteria.city?.trim());
    const hasDistrict = Boolean(criteria.district?.trim());

    if (!hasGps && !hasCity && !hasDistrict) {
      return true;
    }

    if (hasGps) {
      if (proximity.withinReach !== null) {
        return proximity.withinReach;
      }
      // Fallback when store lacks coordinates: match detected region tier
      if (hasDistrict) return proximity.tier === 1;
      if (hasCity) return proximity.tier <= 2;
      return false;
    }

    // Manual region filter without GPS coordinates
    if (hasDistrict) {
      return proximity.tier === 1;
    }
    if (hasCity) {
      return proximity.tier <= 2;
    }
    return true;
  }

  /**
   * Hybrid proximity evaluator:
   * Uses genuine Haversine distance when both buyer and store have valid coordinates,
   * otherwise falls back to normalized City + District 3-tier matching.
   */
  static evaluateStoreProximity(
    store: {
      city: string;
      district: string;
      latitude?: Prisma.Decimal | number | null;
      longitude?: Prisma.Decimal | number | null;
    },
    criteria: {
      city?: string;
      district?: string;
      lat?: number;
      lng?: number;
      radiusKm?: number;
    }
  ): { tier: number; label: string; distanceKm: number | null; withinReach: boolean | null } {
    const radiusKm = criteria.radiusKm && criteria.radiusKm > 0 ? criteria.radiusKm : DEFAULT_REACH_RADIUS_KM;
    const sLat = store.latitude !== null && store.latitude !== undefined ? Number(store.latitude) : null;
    const sLng = store.longitude !== null && store.longitude !== undefined ? Number(store.longitude) : null;

    if (isValidCoordinatePair(criteria.lat, criteria.lng) && isValidCoordinatePair(sLat, sLng)) {
      const distanceKm = calculateHaversineKm(criteria.lat!, criteria.lng!, sLat!, sLng!);
      const withinReach = distanceKm <= radiusKm;

      if (withinReach) {
        return {
          tier: 1,
          label: `Dalam Jangkauan (${distanceKm.toFixed(1)} km)`,
          distanceKm,
          withinReach: true,
        };
      }

      const sameCity =
        criteria.city &&
        normalizeIndonesianRegionName(store.city).toLowerCase() ===
          normalizeIndonesianRegionName(criteria.city).toLowerCase();

      return {
        tier: sameCity ? 2 : 3,
        label: sameCity
          ? `${distanceKm.toFixed(1)} km • Satu Kota`
          : `${distanceKm.toFixed(1)} km • Luar Kota`,
        distanceKm,
        withinReach: false,
      };
    }

    const fallback = this.calculateLocationTier(
      store.city,
      store.district,
      criteria.city,
      criteria.district
    );
    return {
      tier: fallback.tier,
      label: fallback.label,
      distanceKm: null,
      withinReach: null,
    };
  }

  /**
   * Discover published stores with hybrid GPS Haversine + 3-tier location ranking
   */
  static async listPublishedStores(query: {
    city?: string;
    district?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    nearbyOnly?: boolean;
    q?: string;
    categoryId?: string;
    sortBy?: 'location' | 'products_desc' | 'newest' | 'name_asc';
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.StoreWhereInput = {
      status: 'PUBLISHED',
      ...(query.categoryId
        ? {
            products: {
              some: {
                status: 'ACTIVE',
                categoryId: query.categoryId,
              },
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
              { district: { contains: query.q, mode: 'insensitive' } },
              { city: { contains: query.q, mode: 'insensitive' } },
              {
                products: {
                  some: {
                    status: 'ACTIVE',
                    name: { contains: query.q, mode: 'insensitive' },
                  },
                },
              },
            ],
          }
        : {}),
    };

    // Load published stores
    const allStores = await prisma.store.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        bannerUrl: true,
        province: true,
        city: true,
        district: true,
        fullAddress: true,
        latitude: true,
        longitude: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            products: {
              where: { status: 'ACTIVE' },
            },
          },
        },
      },
    });

    const radiusKm = query.radiusKm && query.radiusKm > 0 ? query.radiusKm : DEFAULT_REACH_RADIUS_KM;

    // Compute ranking tier and optional distance for every store
    const mappedStores = allStores.map((store) => {
      const proximity = this.evaluateStoreProximity(store, {
        city: query.city,
        district: query.district,
        lat: query.lat,
        lng: query.lng,
        radiusKm,
      });
      const { latitude: _lat, longitude: _lng, ...publicStore } = store;
      return {
        ...publicStore,
        tier: proximity.tier,
        locationBadge: proximity.label,
        distanceKm: proximity.distanceKm,
        withinReach: proximity.withinReach,
      };
    });

    const rankedStores = query.nearbyOnly
      ? mappedStores.filter((s) =>
          this.isWithinNearbyFilter(s, {
            city: query.city,
            district: query.district,
            lat: query.lat,
            lng: query.lng,
          })
        )
      : mappedStores;

    // Sort according to requested sortBy
    const sortBy = query.sortBy || 'location';
    rankedStores.sort((a, b) => {
      if (sortBy === 'products_desc') {
        if (b._count.products !== a._count.products) return b._count.products - a._count.products;
        return a.tier - b.tier;
      }
      if (sortBy === 'newest') {
        const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (diff !== 0) return diff;
        return a.tier - b.tier;
      }
      if (sortBy === 'name_asc') {
        const cmp = a.name.localeCompare(b.name, 'id');
        if (cmp !== 0) return cmp;
        return a.tier - b.tier;
      }
      // Default: 'location' — Tier 1 > Tier 2 > Tier 3, GPS-verified closer stores first, then product count DESC
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.distanceKm !== null && b.distanceKm === null) return -1;
      if (a.distanceKm === null && b.distanceKm !== null) return 1;
      if (a.distanceKm !== null && b.distanceKm !== null && a.distanceKm !== b.distanceKm) {
        return a.distanceKm - b.distanceKm;
      }
      if (b._count.products !== a._count.products) return b._count.products - a._count.products;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Collect distinct active regions for UI location selector
    const allPublishedRegions = await prisma.store.findMany({
      where: { status: 'PUBLISHED' },
      select: { city: true, district: true },
      distinct: ['city', 'district'],
      orderBy: [{ city: 'asc' }, { district: 'asc' }],
    });

    const total = rankedStores.length;
    const paginatedItems = rankedStores.slice(skip, skip + limit);

    return {
      items: paginatedItems,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        sortBy,
        nearbyOnly: Boolean(query.nearbyOnly),
        availableLocations: allPublishedRegions,
        filterLocation: {
          city: query.city || null,
          district: query.district || null,
        },
      },
    };
  }

  /**
   * Get public store profile and catalog by store slug
   */
  static async getStoreBySlug(slug: string) {
    const store = await prisma.store.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        bannerUrl: true,
        province: true,
        city: true,
        district: true,
        fullAddress: true,
        whatsappSetting: {
          select: {
            whatsappNumber: true,
            isActive: true,
          },
        },
        products: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' },
          include: {
            category: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
      },
    });

    if (!store) {
      throw new MarketplaceError('STORE_NOT_FOUND', 'Toko tidak ditemukan atau sedang tidak aktif', 404);
    }

    return store;
  }

  /**
   * Search active products across published stores, ranked by customer location
   */
  static async searchProducts(query: {
    q?: string;
    categoryId?: string;
    city?: string;
    district?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    nearbyOnly?: boolean;
    sortBy?: 'location' | 'price_asc' | 'price_desc' | 'newest';
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      status: 'ACTIVE',
      store: { status: 'PUBLISHED' },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
              { category: { name: { contains: query.q, mode: 'insensitive' } } },
              { store: { name: { contains: query.q, mode: 'insensitive' } } },
              { store: { city: { contains: query.q, mode: 'insensitive' } } },
              { store: { district: { contains: query.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const allProducts = await prisma.product.findMany({
      where,
      include: {
        category: {
          select: { id: true, name: true, slug: true },
        },
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
            province: true,
            city: true,
            district: true,
            latitude: true,
            longitude: true,
          },
        },
      },
    });

    const radiusKm = query.radiusKm && query.radiusKm > 0 ? query.radiusKm : DEFAULT_REACH_RADIUS_KM;

    // Rank products based on hybrid store proximity
    const mappedProducts = allProducts.map((p) => {
      const proximity = this.evaluateStoreProximity(p.store, {
        city: query.city,
        district: query.district,
        lat: query.lat,
        lng: query.lng,
        radiusKm,
      });
      const { latitude: _lat, longitude: _lng, ...publicStore } = p.store;
      return {
        ...p,
        store: publicStore,
        tier: proximity.tier,
        locationBadge: proximity.label,
        distanceKm: proximity.distanceKm,
        withinReach: proximity.withinReach,
      };
    });

    const rankedProducts = query.nearbyOnly
      ? mappedProducts.filter((p) =>
          this.isWithinNearbyFilter(p, {
            city: query.city,
            district: query.district,
            lat: query.lat,
            lng: query.lng,
          })
        )
      : mappedProducts;

    const sortBy = query.sortBy || 'location';
    rankedProducts.sort((a, b) => {
      if (sortBy === 'price_asc') {
        const diff = Number(a.price) - Number(b.price);
        if (diff !== 0) return diff;
        return a.tier - b.tier;
      }
      if (sortBy === 'price_desc') {
        const diff = Number(b.price) - Number(a.price);
        if (diff !== 0) return diff;
        return a.tier - b.tier;
      }
      if (sortBy === 'newest') {
        const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (diff !== 0) return diff;
        return a.tier - b.tier;
      }
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.distanceKm !== null && b.distanceKm === null) return -1;
      if (a.distanceKm === null && b.distanceKm !== null) return 1;
      if (a.distanceKm !== null && b.distanceKm !== null && a.distanceKm !== b.distanceKm) {
        return a.distanceKm - b.distanceKm;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const total = rankedProducts.length;
    const paginated = rankedProducts.slice(skip, skip + limit);

    return {
      items: paginated,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single product detail by ID
   */
  static async getProductById(productId: string) {
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        status: 'ACTIVE',
        store: { status: 'PUBLISHED' },
      },
      include: {
        category: true,
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
            province: true,
            city: true,
            district: true,
            fullAddress: true,
            whatsappSetting: {
              select: {
                whatsappNumber: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      throw new MarketplaceError('PRODUCT_NOT_FOUND', 'Produk tidak ditemukan atau tidak tersedia', 404);
    }

    return product;
  }

  /**
   * Marketplace home feed
   */
  static async getHomeFeed(city?: string, district?: string) {
    const [categories, storesResult, recentProducts] = await Promise.all([
      CategoryService.listCategories(),
      this.listPublishedStores({ city, district, limit: 8 }),
      this.searchProducts({ city, district, limit: 12 }),
    ]);

    return {
      categories,
      rankedStores: storesResult.items,
      recentProducts: recentProducts.items,
      userLocation: {
        city: city || null,
        district: district || null,
      },
    };
  }
}

export class MarketplaceError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'MarketplaceError';
  }
}
