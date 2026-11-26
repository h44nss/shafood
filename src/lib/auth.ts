import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { UserRole, JWTPayload } from '@/types';
import { apiError } from '@/lib/api-response';

const JWT_ACCESS_SECRET = new TextEncoder().encode(
  process.env.JWT_ACCESS_SECRET || 'fallback-access-secret-at-least-32-chars-long-for-dev'
);

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signAccessToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_ACCESS_SECRET);
}

export async function verifyAccessToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_ACCESS_SECRET);
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

export async function authenticateRequest(
  request: Request
): Promise<{ success: true; user: JWTPayload } | { success: false; response: Response }> {
  const authHeader = request.headers.get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      success: false,
      response: apiError('UNAUTHORIZED', 'Missing or invalid authorization header', 401),
    };
  }

  const token = authHeader.substring(7).trim();
  const payload = await verifyAccessToken(token);

  if (!payload) {
    return {
      success: false,
      response: apiError('UNAUTHORIZED', 'Invalid or expired token', 401),
    };
  }

  return { success: true, user: payload };
}

export function authorizeRole(
  user: JWTPayload,
  allowedRoles: UserRole[]
): { success: true } | { success: false; response: Response } {
  if (!allowedRoles.includes(user.role)) {
    return {
      success: false,
      response: apiError('FORBIDDEN', 'Insufficient permissions for this resource', 403),
    };
  }
  return { success: true };
}
