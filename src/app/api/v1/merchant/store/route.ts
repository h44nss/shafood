import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody } from '@/lib/validation';
import { createStoreSchema, updateStoreSchema } from '@/lib/validations/store.schema';
import { StoreService, StoreError } from '@/services/store.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  const validation = await validateBody(createStoreSchema, request);
  if (!validation.success) return validation.response;

  try {
    const store = await StoreService.createStore(auth.user.userId, validation.data);
    return apiSuccess(store, undefined, 201);
  } catch (err) {
    if (err instanceof StoreError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Create store error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const store = await StoreService.getOwnStore(auth.user.userId);
    return apiSuccess(store);
  } catch (err) {
    if (err instanceof StoreError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Get store error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  const validation = await validateBody(updateStoreSchema, request);
  if (!validation.success) return validation.response;

  try {
    const store = await StoreService.updateStore(auth.user.userId, validation.data);
    return apiSuccess(store);
  } catch (err) {
    if (err instanceof StoreError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Update store error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
