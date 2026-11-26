import { prisma } from '@/lib/prisma';
import { CustomerService } from '@/services/customer.service';
import { normalizePhoneNumber } from '@/lib/phone';
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_TEMPLATE, renderWhatsAppMessage } from '@/lib/whatsapp-template';
import { Prisma } from '@prisma/client';

export class OrderService {
  /**
   * Helper to format currency in Indonesian Rupiah
   */
  private static formatRupiah(num: number | bigint | Prisma.Decimal): string {
    const val = num instanceof Prisma.Decimal ? Number(num.toFixed(0)) : Number(num);
    return 'Rp' + val.toLocaleString('id-ID');
  }

  /**
   * Generate human-readable order number: SF-YYYYMMDD-XXXX
   */
  private static generateOrderNumber(): string {
    const date = new Date();
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `SF-${yyyy}${mm}${dd}-${rand}`;
  }

  /**
   * Renders the WhatsApp order message using order snapshot data
   */
  private static renderOrderMessage(
    template: string,
    params: {
      nama_toko: string;
      nama_pembeli: string;
      no_hp_pembeli: string;
      alamat_pembeli: string;
      kecamatan_pembeli: string;
      kota_pembeli: string;
      daftar_produk: string;
      total_produk: string;
      subtotal: string;
      nomor_pesanan: string;
    }
  ): string {
    let result = template;
    for (const [key, value] of Object.entries(params)) {
      result = result.replaceAll(`{{${key}}}`, value);
    }
    return result;
  }

  /**
   * Checkout active cart and create immutable OrderIntent and OrderItem snapshots
   */
  static async checkoutCart(userId: string) {
    // 1. Validate customer profile and primary address
    const { customer, address } = await CustomerService.validateCheckoutReady(userId);

    // 2. Fetch cart with items, products, and store
    const cart = await prisma.cart.findUnique({
      where: { customerId: customer.id },
      include: {
        store: {
          include: {
            whatsappSetting: true,
          },
        },
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0 || !cart.store) {
      throw new OrderError('EMPTY_CART', 'Keranjang Anda kosong', 400);
    }

    const store = cart.store;

    // 3. Revalidate store status and WhatsApp configuration
    if (store.status !== 'PUBLISHED') {
      throw new OrderError('STORE_PAUSED', 'Toko sedang tidak menerima pesanan baru', 409);
    }

    if (!store.whatsappSetting || !store.whatsappSetting.whatsappNumber || !store.whatsappSetting.isActive) {
      throw new OrderError('WHATSAPP_NOT_CONFIGURED', 'Toko belum mengaktifkan nomor WhatsApp pesanan', 409);
    }

    // 4. Revalidate all products and calculate line items & subtotal (Decimal-safe)
    let subtotalDecimal = new Prisma.Decimal(0);
    let totalItemsCount = 0;
    const orderItemSnapshots: {
      productId: string;
      productName: string;
      unitPrice: Prisma.Decimal;
      quantity: number;
      lineSubtotal: Prisma.Decimal;
    }[] = [];

    const productListLines: string[] = [];

    for (let i = 0; i < cart.items.length; i++) {
      const item = cart.items[i];
      const prod = item.product;

      // Revalidate product belongs to store and is active
      if (prod.storeId !== store.id || prod.status !== 'ACTIVE') {
        throw new OrderError(
          'PRODUCT_UNAVAILABLE',
          `Produk "${prod.name}" sudah tidak tersedia atau nonaktif`,
          409
        );
      }

      // Revalidate stock
      if (prod.stock < item.quantity) {
        throw new OrderError(
          'INSUFFICIENT_STOCK',
          `Stok produk "${prod.name}" tidak mencukupi (tersedia: ${prod.stock})`,
          409
        );
      }

      const unitPriceDecimal = new Prisma.Decimal(prod.price);
      const lineSubtotalDecimal = unitPriceDecimal.mul(item.quantity);
      subtotalDecimal = subtotalDecimal.plus(lineSubtotalDecimal);
      totalItemsCount += item.quantity;

      orderItemSnapshots.push({
        productId: prod.id,
        productName: prod.name,
        unitPrice: unitPriceDecimal,
        quantity: item.quantity,
        lineSubtotal: lineSubtotalDecimal,
      });

      // Format readable multi-line item for WhatsApp {{daftar_produk}}
      productListLines.push(
        `${i + 1}. ${prod.name}\n   ${this.formatRupiah(unitPriceDecimal)} × ${item.quantity} = ${this.formatRupiah(lineSubtotalDecimal)}`
      );
    }

    const subtotalFormatted = this.formatRupiah(subtotalDecimal);
    const daftarProdukFormatted = productListLines.join('\n\n');
    const orderNumber = this.generateOrderNumber();

    // 5. Render WhatsApp Message using store template
    const templateText = store.whatsappSetting.messageTemplate || DEFAULT_WHATSAPP_TEMPLATE;
    const renderedMessage = renderWhatsAppMessage(templateText, {
      nama_toko: store.name,
      nama_pembeli: customer.user.name,
      no_hp_pembeli: customer.phone,
      alamat_pembeli: address.addressDetail,
      kecamatan_pembeli: address.district,
      kota_pembeli: address.city,
      daftar_produk: daftarProdukFormatted,
      total_produk: `${totalItemsCount} item`,
      subtotal: subtotalFormatted,
      nomor_pesanan: orderNumber,
    });

    const normalizedStoreWa = normalizePhoneNumber(store.whatsappSetting.whatsappNumber);
    const whatsappUrl = buildWhatsAppUrl(normalizedStoreWa, renderedMessage);

    // 6. Execute PostgreSQL Database Transaction
    const orderIntent = await prisma.$transaction(async (tx) => {
      // Create immutable order intent snapshot
      const createdIntent = await tx.orderIntent.create({
        data: {
          orderNumber,
          customerId: customer.id,
          storeId: store.id,
          status: 'WHATSAPP_READY',
          customerNameSnapshot: customer.user.name,
          customerPhoneSnapshot: customer.phone,
          recipientNameSnapshot: address.recipientName,
          deliveryPhoneSnapshot: address.phone,
          provinceSnapshot: address.province,
          citySnapshot: address.city,
          districtSnapshot: address.district,
          addressSnapshot: address.addressDetail,
          subtotal: subtotalDecimal,
          whatsappNumberSnapshot: normalizedStoreWa,
          templateSnapshot: templateText,
          messageSnapshot: renderedMessage,
          items: {
            create: orderItemSnapshots.map((snap) => ({
              productId: snap.productId,
              productNameSnapshot: snap.productName,
              unitPriceSnapshot: snap.unitPrice,
              quantity: snap.quantity,
              lineSubtotal: snap.lineSubtotal,
            })),
          },
        },
        include: {
          items: true,
          store: {
            select: { id: true, name: true, slug: true },
          },
        },
      });

      // Clear customer's cart only after successful order intent creation
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      await tx.cart.update({
        where: { id: cart.id },
        data: { storeId: null },
      });

      return createdIntent;
    });

    return {
      id: orderIntent.id,
      orderNumber: orderIntent.orderNumber,
      status: orderIntent.status,
      subtotal: subtotalDecimal.toString(),
      itemCount: totalItemsCount,
      whatsappUrl,
      messagePreview: renderedMessage,
      store: orderIntent.store,
      createdAt: orderIntent.createdAt,
    };
  }

  /**
   * List customer's own order intents
   */
  static async listCustomerOrders(userId: string) {
    const customer = await prisma.customerProfile.findUnique({
      where: { userId },
      include: { user: { select: { status: true } } },
    });

    if (!customer) {
      throw new OrderError('FORBIDDEN', 'Hanya akun pembeli yang dapat melihat riwayat pesanan', 403);
    }

    if (customer.user.status === 'SUSPENDED') {
      throw new OrderError('ACCOUNT_SUSPENDED', 'Akun Anda sedang dinonaktifkan', 403);
    }

    const orders = await prisma.orderIntent.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: 'desc' },
      include: {
        store: {
          select: { id: true, name: true, slug: true },
        },
        items: true,
      },
    });

    return orders;
  }

  /**
   * Get single order intent detail by ID
   */
  static async getOrderById(userId: string, orderId: string) {
    const order = await prisma.orderIntent.findUnique({
      where: { id: orderId },
      include: {
        store: {
          select: { id: true, name: true, slug: true },
        },
        customer: {
          select: { userId: true },
        },
        items: true,
      },
    });

    if (!order || order.customer.userId !== userId) {
      throw new OrderError('NOT_FOUND', 'Pesanan tidak ditemukan', 404);
    }

    const whatsappUrl = buildWhatsAppUrl(
      normalizePhoneNumber(order.whatsappNumberSnapshot),
      order.messageSnapshot
    );

    return {
      ...order,
      whatsappUrl,
    };
  }

  /**
   * Record best-effort telemetry when customer clicks to open WhatsApp
   */
  static async recordWhatsAppOpened(userId: string, orderId: string) {
    const order = await prisma.orderIntent.findUnique({
      where: { id: orderId },
      include: { customer: { select: { userId: true } } },
    });

    if (!order || order.customer.userId !== userId) {
      throw new OrderError('NOT_FOUND', 'Pesanan tidak ditemukan', 404);
    }

    await prisma.orderIntent.update({
      where: { id: orderId },
      data: { whatsappOpenedAt: new Date() },
    });

    return { success: true, recorded: true };
  }
}

export class OrderError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'OrderError';
  }
}
