import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody } from '@/lib/validation';
import { updateStoreStatusSchema } from '@/lib/validations/store.schema';
import { StoreService, StoreError } from '@/services/store.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  const validation = await validateBody(updateStoreStatusSchema, request);
  if (!validation.success) return validation.response;

  try {
    const store = await StoreService.updateStoreStatus(auth.user.userId, validation.data);
    return apiSuccess(store);
  } catch (err) {
    if (err instanceof StoreError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Update store status error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
