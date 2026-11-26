export type UserRole = 'SUPER_ADMIN' | 'MERCHANT' | 'CUSTOMER';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type StoreStatus = 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'SUSPENDED';
export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK';
export type OrderIntentStatus = 'CREATED' | 'WHATSAPP_READY' | 'CANCELLED' | 'EXPIRED';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}
