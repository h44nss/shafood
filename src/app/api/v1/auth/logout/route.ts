import { apiSuccess } from '@/lib/api-response';

export async function POST() {
  return apiSuccess({ message: 'Logout berhasil' });
}
