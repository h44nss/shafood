import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody } from '@/lib/validation';
import { upsertAddressSchema } from '@/lib/validations/customer.schema';
import { CustomerService, CustomerError } from '@/services/customer.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const address = await CustomerService.getPrimaryAddress(auth.user.userId);
    return apiSuccess(address);
  } catch (err) {
    if (err instanceof CustomerError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Get customer address error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['CUSTOMER']);
  if (!roleCheck.success) return roleCheck.response;

  const validation = await validateBody(upsertAddressSchema, request);
  if (!validation.success) return validation.response;

  try {
    const address = await CustomerService.upsertPrimaryAddress(auth.user.userId, validation.data);
    return apiSuccess(address);
  } catch (err) {
    if (err instanceof CustomerError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Upsert customer address error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
