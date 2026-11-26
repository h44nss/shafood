import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody, isValidUuid } from '@/lib/validation';
import { updateUserStatusSchema } from '@/lib/validations/admin.schema';
import { AdminService, AdminError } from '@/services/admin.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['SUPER_ADMIN']);
  if (!roleCheck.success) return roleCheck.response;

  if (!isValidUuid(params.id)) {
    return apiError('INVALID_ID', 'Format ID pengguna tidak valid', 400);
  }

  const validation = await validateBody(updateUserStatusSchema, request);
  if (!validation.success) return validation.response;

  try {
    const updated = await AdminService.updateUserStatus(
      auth.user.userId,
      params.id,
      validation.data.status
    );
    return apiSuccess(updated);
  } catch (err) {
    if (err instanceof AdminError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Update user status error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
