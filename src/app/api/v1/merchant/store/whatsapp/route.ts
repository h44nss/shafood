import { NextRequest } from 'next/server';
import { authenticateRequest, authorizeRole } from '@/lib/auth';
import { validateBody } from '@/lib/validation';
import { updateWhatsAppSettingSchema } from '@/lib/validations/store.schema';
import { StoreService, StoreError } from '@/services/store.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  try {
    const setting = await StoreService.getWhatsAppSetting(auth.user.userId);
    return apiSuccess(setting);
  } catch (err) {
    if (err instanceof StoreError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Get WhatsApp setting error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}

export async function PUT(request: NextRequest) {
  const auth = await authenticateRequest(request);
  if (!auth.success) return auth.response;

  const roleCheck = authorizeRole(auth.user, ['MERCHANT']);
  if (!roleCheck.success) return roleCheck.response;

  const validation = await validateBody(updateWhatsAppSettingSchema, request);
  if (!validation.success) return validation.response;

  try {
    const setting = await StoreService.updateWhatsAppSetting(auth.user.userId, validation.data);
    return apiSuccess(setting);
  } catch (err) {
    if (err instanceof StoreError) {
      return apiError(err.code, err.message, err.status);
    }
    console.error('Update WhatsApp setting error:', err);
    return apiError('INTERNAL_ERROR', 'Terjadi kesalahan sistem', 500);
  }
}
