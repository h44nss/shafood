import { apiSuccess } from '@/lib/api-response';

export async function GET() {
  return apiSuccess({
    status: 'ok',
    service: 'ShaFood API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
}
