import { NextRequest } from 'next/server';
import { validateBody } from '@/lib/validation';
import { loginSchema } from '@/lib/validations/auth.schema';
import { AuthService, AuthError } from '@/services/auth.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function POST(request: NextRequest) {
  const validation = await validateBody(loginSchema, request);
  if (!validation.success) {
    return validation.response;
  }

  try {
    const result = await AuthService.login(validation.data);
    return apiSuccess(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Login error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
