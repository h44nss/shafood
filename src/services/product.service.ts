import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { CreateProductDTO, UpdateProductDTO, UpdateProductStatusDTO } from '@/lib/validations/product.schema';
import { ProductStatus } from '@/types';
import { Prisma } from '@prisma/client';

export class ProductService {
  /**
   * Helper to ensure user is a merchant and has an active store
   */
  private static async getMerchantStore(userId: string) {
    const profile = await prisma.merchantProfile.findUnique({
      where: { userId },
      include: { store: true },
    });

    if (!profile) {
      throw new ProductError('FORBIDDEN', 'Hanya akun merchant yang dapat mengelola produk', 403);
    }

    if (!profile.store) {
      throw new ProductError('STORE_NOT_FOUND', 'Silakan buat profil toko terlebih dahulu', 400);
    }

    return profile.store;
  }

  /**
   * Helper to generate a unique slug for a product within a store
   */
  private static async generateProductSlug(storeId: string, name: string): Promise<string> {
    const baseSlug = slugify(name);
    let slug = baseSlug;
    let count = 1;

    while (await prisma.product.findUnique({ where: { storeId_slug: { storeId, slug } } })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    return slug;
  }

  /**
   * Create a new product for the merchant's store
   */
  static async createProduct(userId: string, data: CreateProductDTO) {
    const store = await this.getMerchantStore(userId);

    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category || !category.isActive) {
      throw new ProductError('CATEGORY_NOT_FOUND', 'Kategori produk tidak ditemukan', 404);
    }

    const slug = await this.generateProductSlug(store.id, data.name);

    const product = await prisma.product.create({
      data: {
        storeId: store.id,
        categoryId: data.categoryId,
        name: data.name,
        slug,
        description: data.description,
        price: new Prisma.Decimal(data.price),
        stock: data.stock,
        imageUrl: data.imageUrl || null,
        status: data.status as ProductStatus,
      },
      include: {
        category: true,
      },
    });

    return product;
  }

  /**
   * List merchant's own products with pagination, search, and filtering
   */
  static async listMerchantProducts(
    userId: string,
    query: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      categoryId?: string;
    }
  ) {
    const store = await this.getMerchantStore(userId);

    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      storeId: store.id,
      ...(query.status ? { status: query.status as ProductStatus } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.search
        ? {
            name: {
              contains: query.search,
              mode: 'insensitive',
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single product ensuring it belongs to the merchant's store
   */
  static async getProductById(userId: string, productId: string) {
    const store = await this.getMerchantStore(userId);

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        storeId: store.id,
      },
      include: {
        category: true,
      },
    });

    if (!product) {
      throw new ProductError('NOT_FOUND', 'Produk tidak ditemukan atau bukan milik Anda', 404);
    }

    return product;
  }

  /**
   * Update own product
   */
  static async updateProduct(userId: string, productId: string, data: UpdateProductDTO) {
    const store = await this.getMerchantStore(userId);

    const existing = await prisma.product.findFirst({
      where: { id: productId, storeId: store.id },
    });

    if (!existing) {
      throw new ProductError('NOT_FOUND', 'Produk tidak ditemukan atau bukan milik Anda', 404);
    }

    let slugUpdate: { slug?: string } = {};
    if (data.name && data.name !== existing.name) {
      slugUpdate.slug = await this.generateProductSlug(store.id, data.name);
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(slugUpdate.slug ? { slug: slugUpdate.slug } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.categoryId ? { categoryId: data.categoryId } : {}),
        ...(data.price !== undefined ? { price: new Prisma.Decimal(data.price) } : {}),
        ...(data.stock !== undefined ? { stock: data.stock } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl || null } : {}),
        ...(data.status ? { status: data.status as ProductStatus } : {}),
      },
      include: {
        category: true,
      },
    });

    return updated;
  }

  /**
   * Delete own product
   */
  static async deleteProduct(userId: string, productId: string) {
    const store = await this.getMerchantStore(userId);

    const existing = await prisma.product.findFirst({
      where: { id: productId, storeId: store.id },
    });

    if (!existing) {
      throw new ProductError('NOT_FOUND', 'Produk tidak ditemukan atau bukan milik Anda', 404);
    }

    await prisma.product.delete({
      where: { id: productId },
    });

    return { id: productId, deleted: true };
  }

  /**
   * Quick status change for own product
   */
  static async updateProductStatus(userId: string, productId: string, data: UpdateProductStatusDTO) {
    const store = await this.getMerchantStore(userId);

    const existing = await prisma.product.findFirst({
      where: { id: productId, storeId: store.id },
    });

    if (!existing) {
      throw new ProductError('NOT_FOUND', 'Produk tidak ditemukan atau bukan milik Anda', 404);
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: { status: data.status as ProductStatus },
    });

    return updated;
  }
}

export class ProductError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'ProductError';
  }
}
