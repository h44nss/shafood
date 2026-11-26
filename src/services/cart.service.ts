import { prisma } from '@/lib/prisma';
import { AddItemDTO } from '@/lib/validations/cart.schema';
import { Prisma } from '@prisma/client';

export class CartService {
  /**
   * Helper to ensure user is customer and get customer profile
   */
  private static async getCustomerProfile(userId: string) {
    const profile = await prisma.customerProfile.findUnique({
      where: { userId },
      include: { user: { select: { status: true } } },
    });

    if (!profile) {
      throw new CartError('FORBIDDEN', 'Hanya akun pembeli yang dapat memiliki keranjang', 403);
    }

    if (profile.user.status === 'SUSPENDED') {
      throw new CartError('ACCOUNT_SUSPENDED', 'Akun Anda sedang dinonaktifkan', 403);
    }

    return profile;
  }

  /**
   * Helper to get or create active cart for customer
   */
  private static async getOrCreateCart(customerId: string) {
    let cart = await prisma.cart.findUnique({
      where: { customerId },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { customerId },
      });
    }

    return cart;
  }

  /**
   * Get active cart with items, product info, and calculated subtotal
   */
  static async getCart(userId: string) {
    const customer = await this.getCustomerProfile(userId);
    const cart = await this.getOrCreateCart(customer.id);

    const fullCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
            city: true,
            district: true,
            status: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                stock: true,
                status: true,
                imageUrl: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!fullCart) {
      return {
        id: cart.id,
        store: null,
        items: [],
        subtotal: '0.00',
        totalItems: 0,
      };
    }

    // Calculate subtotal using precision Prisma.Decimal (no floating-point arithmetic)
    let subtotalDecimal = new Prisma.Decimal(0);
    let totalItems = 0;

    const items = fullCart.items.map((item) => {
      const unitPrice = new Prisma.Decimal(item.product.price);
      const lineSubtotal = unitPrice.mul(item.quantity);
      subtotalDecimal = subtotalDecimal.plus(lineSubtotal);
      totalItems += item.quantity;

      return {
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        price: unitPrice.toString(),
        quantity: item.quantity,
        stock: item.product.stock,
        isAvailable: item.product.status === 'ACTIVE' && item.product.stock >= item.quantity,
        imageUrl: item.product.imageUrl,
        lineSubtotal: lineSubtotal.toString(),
      };
    });

    return {
      id: fullCart.id,
      store: fullCart.store,
      items,
      subtotal: subtotalDecimal.toString(),
      totalItems,
    };
  }

  /**
   * Add product to cart with strict single-store enforcement
   */
  static async addItem(userId: string, data: AddItemDTO) {
    const customer = await this.getCustomerProfile(userId);
    const cart = await this.getOrCreateCart(customer.id);

    // Verify product exists and active
    const product = await prisma.product.findUnique({
      where: { id: data.productId },
      include: {
        store: {
          select: { id: true, name: true, status: true },
        },
      },
    });

    if (!product || product.status !== 'ACTIVE') {
      throw new CartError('PRODUCT_UNAVAILABLE', 'Produk tidak tersedia atau sedang dinonaktifkan', 409);
    }

    if (product.store.status !== 'PUBLISHED') {
      throw new CartError('PRODUCT_UNAVAILABLE', 'Toko sedang tidak menerima pesanan', 409);
    }

    if (product.stock < data.quantity) {
      throw new CartError(
        'INSUFFICIENT_STOCK',
        `Stok produk tidak mencukupi (tersedia: ${product.stock})`,
        409
      );
    }

    // Enforce Single-Store Cart Rule
    if (cart.storeId && cart.storeId !== product.storeId) {
      if (data.replace) {
        // Customer explicitly chose to clear and switch store
        await prisma.$transaction([
          prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
          prisma.cart.update({
            where: { id: cart.id },
            data: { storeId: product.storeId },
          }),
        ]);
      } else {
        // Return 409 CART_STORE_MISMATCH with clear conflict details
        const currentStore = await prisma.store.findUnique({
          where: { id: cart.storeId },
          select: { id: true, name: true },
        });

        throw new CartStoreMismatchError(
          'Keranjang Anda saat ini berisi menu dari toko lain. Ingin mengosongkan keranjang dan berganti ke toko ini?',
          {
            currentStore: currentStore || { id: cart.storeId, name: 'Toko Lain' },
            newStore: { id: product.store.id, name: product.store.name },
          }
        );
      }
    } else if (!cart.storeId) {
      // First item sets the cart store
      await prisma.cart.update({
        where: { id: cart.id },
        data: { storeId: product.storeId },
      });
    }

    // Check if item already exists in cart
    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: product.id,
        },
      },
    });

    if (existingItem) {
      const newQuantity = existingItem.quantity + data.quantity;
      if (newQuantity > product.stock) {
        throw new CartError(
          'INSUFFICIENT_STOCK',
          `Jumlah melebihi stok yang tersedia (tersedia: ${product.stock})`,
          409
        );
      }

      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: product.id,
          quantity: data.quantity,
        },
      });
    }

    return this.getCart(userId);
  }

  /**
   * Change quantity of a cart item
   */
  static async updateQuantity(userId: string, itemId: string, quantity: number) {
    const customer = await this.getCustomerProfile(userId);
    const cart = await this.getOrCreateCart(customer.id);

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: { product: true },
    });

    if (!item) {
      throw new CartError('NOT_FOUND', 'Item tidak ditemukan di keranjang', 404);
    }

    if (quantity > item.product.stock) {
      throw new CartError(
        'INSUFFICIENT_STOCK',
        `Stok produk tidak mencukupi (tersedia: ${item.product.stock})`,
        409
      );
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    return this.getCart(userId);
  }

  /**
   * Remove a single item from cart
   */
  static async removeItem(userId: string, itemId: string) {
    const customer = await this.getCustomerProfile(userId);
    const cart = await this.getOrCreateCart(customer.id);

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });

    if (!item) {
      throw new CartError('NOT_FOUND', 'Item tidak ditemukan di keranjang', 404);
    }

    await prisma.cartItem.delete({
      where: { id: itemId },
    });

    // If no more items in cart, reset cart storeId
    const remainingCount = await prisma.cartItem.count({
      where: { cartId: cart.id },
    });

    if (remainingCount === 0) {
      await prisma.cart.update({
        where: { id: cart.id },
        data: { storeId: null },
      });
    }

    return this.getCart(userId);
  }

  /**
   * Clear all items in cart
   */
  static async clearCart(userId: string) {
    const customer = await this.getCustomerProfile(userId);
    const cart = await this.getOrCreateCart(customer.id);

    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { cartId: cart.id } }),
      prisma.cart.update({
        where: { id: cart.id },
        data: { storeId: null },
      }),
    ]);

    return { success: true, message: 'Keranjang telah dikosongkan' };
  }
}

export class CartError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'CartError';
  }
}

export class CartStoreMismatchError extends CartError {
  constructor(
    message: string,
    public details: { currentStore: { id: string; name: string }; newStore: { id: string; name: string } }
  ) {
    super('CART_STORE_MISMATCH', message, 409);
    this.name = 'CartStoreMismatchError';
  }
}
