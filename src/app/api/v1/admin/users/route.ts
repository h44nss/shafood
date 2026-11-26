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

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const role = searchParams.get('role') || undefined;
  const status = searchParams.get('status') || undefined;
  const search = searchParams.get('search') || undefined;

  try {
    const result = await AdminService.listUsers({ page, limit, role, status, search });
    return apiSuccess(result.items, result.meta);
  } catch (err) {
    if (err instanceof AdminError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Admin list users error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memuat daftar pengguna', 500);
  }
}
