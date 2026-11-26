import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { DEFAULT_WHATSAPP_TEMPLATE, SUPPORTED_TEMPLATE_VARIABLES, validateTemplate } from '@/lib/whatsapp-template';
import { CreateStoreDTO, UpdateMerchantProfileDTO, UpdateStoreDTO, UpdateStoreStatusDTO, UpdateWhatsAppSettingDTO } from '@/lib/validations/store.schema';
import { StoreStatus } from '@/types';

export class StoreService {
  /**
   * Helper to ensure user is a merchant and retrieve their merchant profile
   */
  private static async getMerchantProfile(userId: string) {
    const profile = await prisma.merchantProfile.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, status: true, createdAt: true } },
        store: true,
      },
    });

    if (!profile) {
      throw new StoreError('FORBIDDEN', 'Hanya akun merchant yang dapat mengakses fitur ini', 403);
    }

    if (profile.user.status === 'SUSPENDED') {
      throw new StoreError('ACCOUNT_SUSPENDED', 'Akun merchant Anda sedang dinonaktifkan', 403);
    }

    return profile;
  }

  /**
   * Helper to generate a collision-free store slug
   */
  private static async generateUniqueSlug(name: string): Promise<string> {
    const baseSlug = slugify(name);
    let slug = baseSlug;
    let count = 1;

    while (await prisma.store.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${count}`;
      count++;
    }

    return slug;
  }

  /**
   * Create a new store for the merchant (Rule: 1 store per merchant in MVP)
   */
  static async createStore(userId: string, data: CreateStoreDTO) {
    const merchant = await this.getMerchantProfile(userId);

    if (merchant.store) {
      throw new StoreError('STORE_EXISTS', 'Anda sudah memiliki toko. Dalam MVP hanya diperbolehkan 1 toko.', 409);
    }

    const slug = await this.generateUniqueSlug(data.name);
    const whatsappNumber = data.whatsappNumber || merchant.phone;

    const store = await prisma.store.create({
      data: {
        merchantId: merchant.id,
        name: data.name,
        slug,
        description: data.description,
        province: data.province,
        city: data.city,
        district: data.district,
        fullAddress: data.fullAddress,
        ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
        ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
        status: 'DRAFT',
        whatsappSetting: {
          create: {
            whatsappNumber,
            messageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
            isActive: true,
          },
        },
      },
      include: {
        whatsappSetting: true,
      },
    });

    return store;
  }

  /**
   * Get own store details for merchant
   */
  static async getOwnStore(userId: string) {
    const merchant = await this.getMerchantProfile(userId);

    if (!merchant.store) {
      throw new StoreError('STORE_NOT_FOUND', 'Toko belum dibuat', 404);
    }

    const store = await prisma.store.findUnique({
      where: { id: merchant.store.id },
      include: {
        whatsappSetting: true,
        _count: {
          select: { products: true },
        },
      },
    });

    return store;
  }

  /**
   * Update own store profile
   */
  static async updateStore(userId: string, data: UpdateStoreDTO) {
    const merchant = await this.getMerchantProfile(userId);

    if (!merchant.store) {
      throw new StoreError('STORE_NOT_FOUND', 'Toko belum dibuat', 404);
    }

    if (merchant.store.status === 'SUSPENDED') {
      throw new StoreError(
        'STORE_SUSPENDED',
        'Toko Anda sedang disuspensi oleh admin dan statusnya tidak dapat diubah',
        403
      );
    }

    let slugUpdate: { slug?: string } = {};
    if (data.name && data.name !== merchant.store.name) {
      slugUpdate.slug = await this.generateUniqueSlug(data.name);
    }

    const updated = await prisma.store.update({
      where: { id: merchant.store.id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(slugUpdate.slug ? { slug: slugUpdate.slug } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.province ? { province: data.province } : {}),
        ...(data.city ? { city: data.city } : {}),
        ...(data.district ? { district: data.district } : {}),
        ...(data.fullAddress ? { fullAddress: data.fullAddress } : {}),
        ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
        ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
      },
      include: {
        whatsappSetting: true,
      },
    });

    return updated;
  }

  /**
   * Update store publication status (DRAFT, PUBLISHED, PAUSED)
   */
  static async updateStoreStatus(userId: string, data: UpdateStoreStatusDTO) {
    const merchant = await this.getMerchantProfile(userId);

    if (!merchant.store) {
      throw new StoreError('STORE_NOT_FOUND', 'Toko belum dibuat', 404);
    }

    if (merchant.store.status === 'SUSPENDED') {
      throw new StoreError(
        'STORE_SUSPENDED',
        'Toko Anda sedang disuspensi oleh admin dan statusnya tidak dapat diubah',
        403
      );
    }

    // If publishing, ensure WhatsApp is configured
    if (data.status === 'PUBLISHED') {
      const wa = await prisma.storeWhatsAppSetting.findUnique({
        where: { storeId: merchant.store.id },
      });

      if (!wa || !wa.whatsappNumber || !wa.isActive) {
        throw new StoreError(
          'WHATSAPP_NOT_CONFIGURED',
          'Harap lengkapi dan aktifkan nomor WhatsApp sebelum mempublikasikan toko',
          422
        );
      }
    }

    const updated = await prisma.store.update({
      where: { id: merchant.store.id },
      data: { status: data.status as StoreStatus },
    });

    return updated;
  }

  /**
   * Get WhatsApp settings for own store
   */
  static async getWhatsAppSetting(userId: string) {
    const merchant = await this.getMerchantProfile(userId);

    if (!merchant.store) {
      throw new StoreError('STORE_NOT_FOUND', 'Toko belum dibuat', 404);
    }

    let setting = await prisma.storeWhatsAppSetting.findUnique({
      where: { storeId: merchant.store.id },
    });

    if (!setting) {
      setting = await prisma.storeWhatsAppSetting.create({
        data: {
          storeId: merchant.store.id,
          whatsappNumber: merchant.phone,
          messageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
          isActive: true,
        },
      });
    }

    return setting;
  }

  /**
   * Update WhatsApp number and template
   */
  static async updateWhatsAppSetting(userId: string, data: UpdateWhatsAppSettingDTO) {
    const merchant = await this.getMerchantProfile(userId);

    if (!merchant.store) {
      throw new StoreError('STORE_NOT_FOUND', 'Toko belum dibuat', 404);
    }

    if (merchant.store.status === 'SUSPENDED') {
      throw new StoreError(
        'STORE_SUSPENDED',
        'Toko Anda sedang disuspensi oleh admin dan statusnya tidak dapat diubah',
        403
      );
    }

    const templateCheck = validateTemplate(data.messageTemplate);
    if (!templateCheck.valid) {
      throw new StoreError(
        'TEMPLATE_INVALID',
        `Variabel berikut tidak didukung: ${templateCheck.unknownVariables.join(', ')}`,
        422
      );
    }

    const updated = await prisma.storeWhatsAppSetting.upsert({
      where: { storeId: merchant.store.id },
      create: {
        storeId: merchant.store.id,
        whatsappNumber: data.whatsappNumber,
        messageTemplate: data.messageTemplate,
        isActive: true,
      },
      update: {
        whatsappNumber: data.whatsappNumber,
        messageTemplate: data.messageTemplate,
        isActive: true,
      },
    });

    return updated;
  }

  /**
   * Get default template and supported variable list
   */
  static getDefaultTemplateInfo() {
    return {
      defaultTemplate: DEFAULT_WHATSAPP_TEMPLATE,
      supportedVariables: SUPPORTED_TEMPLATE_VARIABLES,
    };
  }

  /**
   * Get authenticated merchant's account profile
   */
  static async getMerchantAccountProfile(userId: string) {
    const merchant = await this.getMerchantProfile(userId);
    return {
      id: merchant.user.id,
      name: merchant.user.name,
      email: merchant.user.email,
      role: merchant.user.role,
      status: merchant.user.status,
      ownerName: merchant.ownerName,
      phone: merchant.phone,
      createdAt: merchant.user.createdAt,
      store: merchant.store
        ? {
            id: merchant.store.id,
            name: merchant.store.name,
            slug: merchant.store.slug,
            status: merchant.store.status,
          }
        : null,
    };
  }

  /**
   * Update authenticated merchant's account profile (name, ownerName, phone)
   */
  static async updateMerchantAccountProfile(userId: string, data: UpdateMerchantProfileDTO) {
    const merchant = await this.getMerchantProfile(userId);

    const updated = await prisma.$transaction(async (tx) => {
      const user = data.name
        ? await tx.user.update({
            where: { id: userId },
            data: { name: data.name },
            select: { id: true, name: true, email: true, role: true, status: true },
          })
        : {
            id: merchant.user.id,
            name: merchant.user.name,
            email: merchant.user.email,
            role: merchant.user.role,
            status: merchant.user.status,
          };

      const profile =
        data.ownerName || data.phone
          ? await tx.merchantProfile.update({
              where: { id: merchant.id },
              data: {
                ...(data.ownerName ? { ownerName: data.ownerName } : {}),
                ...(data.phone ? { phone: data.phone } : {}),
              },
            })
          : merchant;

      return {
        ...user,
        ownerName: profile.ownerName,
        phone: profile.phone,
      };
    });

    return updated;
  }
}

export class StoreError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'StoreError';
  }
}
