import { NextRequest } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { AuthService, AuthError } from '@/services/auth.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) {
    return auth.response;
  }

  try {
    const user = await AuthService.getMe(auth.user.userId);
    return apiSuccess(user);
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Get profile error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
