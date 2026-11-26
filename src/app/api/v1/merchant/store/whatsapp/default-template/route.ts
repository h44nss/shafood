import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { StoreService } from '@/services/store.service';
import { apiSuccess } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  const info = StoreService.getDefaultTemplateInfo();
  return apiSuccess(info);
}
