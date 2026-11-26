import { prisma } from '@/lib/prisma';
import { UserRole, UserStatus, StoreStatus } from '@/types';
import { Prisma } from '@prisma/client';

export class AdminService {
  /**
   * Helper to write structured audit logs for sensitive administrative actions
   */
  static async recordAuditLog(params: {
    adminUserId: string;
    action: string;
    resource: string;
    resourceId?: string;
    details?: Record<string, unknown>;
  }) {
    return prisma.auditLog.create({
      data: {
        userId: params.adminUserId,
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId,
        details: (params.details as Prisma.InputJsonValue) || Prisma.JsonNull,
      },
    });
  }

  /**
   * Platform overview statistics
   */
  static async getDashboardOverview() {
    const [
      totalUsers,
      totalMerchants,
      totalCustomers,
      totalStores,
      publishedStores,
      totalOrders,
      whatsappOpenedOrders,
      recentLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'MERCHANT' } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.store.count(),
      prisma.store.count({ where: { status: 'PUBLISHED' } }),
      prisma.orderIntent.count(),
      prisma.orderIntent.count({ where: { whatsappOpenedAt: { not: null } } }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      users: {
        total: totalUsers,
        merchants: totalMerchants,
        customers: totalCustomers,
      },
      stores: {
        total: totalStores,
        published: publishedStores,
      },
      orders: {
        totalIntents: totalOrders,
        whatsappOpened: whatsappOpenedOrders,
        handoffRate: totalOrders > 0 ? ((whatsappOpenedOrders / totalOrders) * 100).toFixed(1) + '%' : '0%',
      },
      recentLogs,
    };
  }

  /**
   * List users with search, role, and status filtering
   */
  static async listUsers(query: {
    page?: number;
    limit?: number;
    role?: string;
    status?: string;
    search?: string;
  }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role as UserRole } : {}),
      ...(query.status ? { status: query.status as UserStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          merchantProfile: {
            select: {
              ownerName: true,
              phone: true,
              store: {
                select: { id: true, name: true, status: true },
              },
            },
          },
          customerProfile: {
            select: { phone: true },
          },
        },
      }),
      prisma.user.count({ where }),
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
   * Suspend or activate a user account
   */
  static async updateUserStatus(adminUserId: string, targetUserId: string, newStatus: UserStatus) {
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
    });

    if (!targetUser) {
      throw new AdminError('NOT_FOUND', 'Pengguna tidak ditemukan', 404);
    }

    if (targetUser.role === 'SUPER_ADMIN' && targetUser.id === adminUserId) {
      throw new AdminError('FORBIDDEN', 'Tidak dapat menonaktifkan akun admin sendiri', 403);
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { status: newStatus },
      select: { id: true, name: true, email: true, role: true, status: true },
    });

    await this.recordAuditLog({
      adminUserId,
      action: 'USER_STATUS_CHANGE',
      resource: 'users',
      resourceId: targetUserId,
      details: { previousStatus: targetUser.status, newStatus },
    });

    return updated;
  }

  /**
   * List all stores for moderation
   */
  static async listStores(query: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.StoreWhereInput = {
      ...(query.status ? { status: query.status as StoreStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { district: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.store.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          merchant: {
            select: {
              ownerName: true,
              phone: true,
              user: { select: { email: true } },
            },
          },
          whatsappSetting: {
            select: { whatsappNumber: true, isActive: true },
          },
          _count: {
            select: { products: true, orderIntents: true },
          },
        },
      }),
      prisma.store.count({ where }),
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
   * Moderate store status (e.g. SUSPENDED or PUBLISHED)
   */
  static async moderateStore(
    adminUserId: string,
    storeId: string,
    newStatus: StoreStatus,
    reason?: string
  ) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      throw new AdminError('NOT_FOUND', 'Toko tidak ditemukan', 404);
    }

    const updated = await prisma.store.update({
      where: { id: storeId },
      data: { status: newStatus },
    });

    await this.recordAuditLog({
      adminUserId,
      action: 'STORE_MODERATION',
      resource: 'stores',
      resourceId: storeId,
      details: {
        storeName: store.name,
        previousStatus: store.status,
        newStatus,
        reason: reason || 'Tindakan moderasi administrator',
      },
    });

    return updated;
  }
}

export class AdminError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400
  ) {
    super(message);
    this.name = 'AdminError';
  }
}
