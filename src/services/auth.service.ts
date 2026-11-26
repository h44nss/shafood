import { prisma } from '@/lib/prisma';
import { hashPassword, comparePassword, signAccessToken } from '@/lib/auth';
import { RegisterCustomerDTO, RegisterMerchantDTO, LoginDTO } from '@/lib/validations/auth.schema';
import { UserRole } from '@/types';

export class AuthService {
  /**
   * Register a new customer with a dedicated CustomerProfile
   */
  static async registerCustomer(data: RegisterCustomerDTO) {
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      throw new AuthError('EMAIL_EXISTS', 'Email sudah terdaftar', 409);
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        role: 'CUSTOMER' as UserRole,
        customerProfile: {
          create: {
            phone: data.phone,
          },
        },
      },
      include: {
        customerProfile: true,
      },
    });

    const token = await signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        phone: user.customerProfile?.phone,
      },
      token,
    };
  }

  /**
   * Register a new merchant with a dedicated MerchantProfile
   */
  static async registerMerchant(data: RegisterMerchantDTO) {
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      throw new AuthError('EMAIL_EXISTS', 'Email sudah terdaftar', 409);
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        role: 'MERCHANT' as UserRole,
        merchantProfile: {
          create: {
            ownerName: data.ownerName,
            phone: data.phone,
          },
        },
      },
      include: {
        merchantProfile: true,
      },
    });

    const token = await signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        ownerName: user.merchantProfile?.ownerName,
        phone: user.merchantProfile?.phone,
      },
      token,
    };
  }

  /**
   * User login with status check and password verification
   */
  static async login(data: LoginDTO) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: {
        merchantProfile: {
          include: {
            store: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
              },
            },
          },
        },
        customerProfile: true,
      },
    });

    if (!user) {
      throw new AuthError('INVALID_CREDENTIALS', 'Email atau password salah', 401);
    }

    if (user.status === 'SUSPENDED') {
      throw new AuthError('ACCOUNT_SUSPENDED', 'Akun Anda sedang dinonaktifkan. Hubungi admin untuk informasi lebih lanjut.', 403);
    }

    if (user.status === 'PENDING') {
      throw new AuthError('ACCOUNT_PENDING', 'Akun Anda masih menunggu verifikasi. Hubungi admin untuk aktivasi.', 403);
    }

    const isMatch = await comparePassword(data.password, user.passwordHash);
    if (!isMatch) {
      throw new AuthError('INVALID_CREDENTIALS', 'Email atau password salah', 401);
    }

    // Update lastLoginAt asynchronously
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        merchantProfile: user.merchantProfile,
        customerProfile: user.customerProfile,
      },
      token,
    };
  }

  /**
   * Get current authenticated user profile
   */
  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        merchantProfile: {
          include: {
            store: true,
          },
        },
        customerProfile: {
          include: {
            address: true,
          },
        },
      },
    });

    if (!user) {
      throw new AuthError('USER_NOT_FOUND', 'Pengguna tidak ditemukan', 404);
    }

    return user;
  }
}

export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'AuthError';
  }
}
