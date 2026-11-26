import { prisma } from '@/lib/prisma';
import { UpdateCustomerProfileDTO, UpsertAddressDTO } from '@/lib/validations/customer.schema';

export class CustomerService {
  /**
   * Helper to ensure user is a customer and retrieve their customer profile
   */
  private static async getCustomerProfile(userId: string) {
    const profile = await prisma.customerProfile.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, name: true, email: true, role: true, status: true } },
        address: true,
      },
    });

    if (!profile) {
      throw new CustomerError('FORBIDDEN', 'Hanya akun pembeli yang dapat mengakses fitur ini', 403);
    }

    if (profile.user.status === 'SUSPENDED') {
      throw new CustomerError('ACCOUNT_SUSPENDED', 'Akun Anda sedang dinonaktifkan', 403);
    }

    return profile;
  }

  /**
   * Get customer profile and primary address
   */
  static async getProfile(userId: string) {
    const profile = await this.getCustomerProfile(userId);
    return {
      id: profile.user.id,
      name: profile.user.name,
      email: profile.user.email,
      phone: profile.phone,
      address: profile.address,
    };
  }

  /**
   * Update customer name and phone
   */
  static async updateProfile(userId: string, data: UpdateCustomerProfileDTO) {
    const profile = await this.getCustomerProfile(userId);

    let updatedName = profile.user.name;
    let updatedPhone = profile.phone;

    if (data.name) {
      const user = await prisma.user.update({
        where: { id: userId },
        data: { name: data.name },
      });
      updatedName = user.name;
    }

    if (data.phone) {
      const cust = await prisma.customerProfile.update({
        where: { id: profile.id },
        data: { phone: data.phone },
      });
      updatedPhone = cust.phone;
    }

    return {
      name: updatedName,
      phone: updatedPhone,
    };
  }

  /**
   * Get customer primary address
   */
  static async getPrimaryAddress(userId: string) {
    const profile = await this.getCustomerProfile(userId);
    return profile.address;
  }

  /**
   * Create or replace customer's single primary address in MVP
   */
  static async upsertPrimaryAddress(userId: string, data: UpsertAddressDTO) {
    const profile = await this.getCustomerProfile(userId);

    const address = await prisma.customerAddress.upsert({
      where: { customerId: profile.id },
      create: {
        customerId: profile.id,
        recipientName: data.recipientName,
        phone: data.phone,
        province: data.province,
        city: data.city,
        district: data.district,
        postalCode: data.postalCode || null,
        addressDetail: data.addressDetail,
      },
      update: {
        recipientName: data.recipientName,
        phone: data.phone,
        province: data.province,
        city: data.city,
        district: data.district,
        postalCode: data.postalCode || null,
        addressDetail: data.addressDetail,
      },
    });

    return address;
  }

  /**
   * Validates customer checkout readiness: customer has phone and primary address
   */
  static async validateCheckoutReady(userId: string) {
    const profile = await this.getCustomerProfile(userId);

    if (!profile.phone) {
      throw new CustomerError('PHONE_REQUIRED', 'Nomor telepon pembeli wajib dilengkapi sebelum checkout', 422);
    }

    if (!profile.address) {
      throw new CustomerError('ADDRESS_REQUIRED', 'Alamat pengiriman utama wajib diisi sebelum checkout', 422);
    }

    return {
      customer: profile,
      address: profile.address,
    };
  }
}

export class CustomerError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'CustomerError';
  }
}
