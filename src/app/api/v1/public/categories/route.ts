import { CategoryService } from '@/services/category.service';
import { apiSuccess, apiError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const categories = await CategoryService.listCategories();
    return apiSuccess(categories);
  } catch (err) {
    console.error('List categories error:', err);
    return apiError('INTERNAL_ERROR', 'Gagal memuat kategori', 500);
  }
}
