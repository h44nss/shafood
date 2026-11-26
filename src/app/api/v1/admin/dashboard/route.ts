import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { AdminService, AdminError } from '@/services/admin.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['SUPER_ADMIN']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const overview = await AdminService.getDashboardOverview();
    return apiSuccess(overview);
  } catch (err) {
    if (err instanceof AdminError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Admin dashboard error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memuat overview admin', 500);
  }
}
