import { NextRequest } from 'next/server';
import { validateBody } from '@/lib/validation';
import { registerCustomerSchema } from '@/lib/validations/auth.schema';
import { AuthService, AuthError } from '@/services/auth.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export async function POST(request: NextRequest) {
  const validation = await validateBody(registerCustomerSchema, request);
  if (!validation.success) {
    return validation.response;
  }

  try {
    const result = await AuthService.registerCustomer(validation.data);
    return apiSuccess(result, undefined, 201);
  } catch (err) {
    if (err instanceof AuthError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Customer registration error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
