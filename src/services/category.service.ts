import { prisma } from '@/lib/prisma';

export const INITIAL_CATEGORIES = [
  { name: 'Makanan Berat', slug: 'makanan-berat', description: 'Nasi, ayam, bebek, olahan daging, dan mie', sortOrder: 1 },
  { name: 'Minuman & Kopi', slug: 'minuman-kopi', description: 'Kopi, teh, jus segar, susu, dan aneka minuman kekinian', sortOrder: 2 },
  { name: 'Camilan & Snack', slug: 'camilan-snack', description: 'Gorengan, keripik, kue basah, dan jajanan pasar', sortOrder: 3 },
  { name: 'Roti & Pastry', slug: 'roti-pastry', description: 'Roti manis, donat, brownies, dan olahan bakery', sortOrder: 4 },
  { name: 'Frozen Food', slug: 'frozen-food', description: 'Makanan beku siap masak dan stok lauk rumah', sortOrder: 5 },
  { name: 'Sambal & Bumbu', slug: 'sambal-bumbu', description: 'Aneka sambal rumahan dan bumbu masak siap pakai', sortOrder: 6 },
];

export class CategoryService {
  /**
   * List all active categories. Auto-seeds initial categories if empty.
   */
  static async listCategories() {
    let categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    if (categories.length === 0) {
      // Seed default categories
      for (const cat of INITIAL_CATEGORIES) {
        await prisma.category.upsert({
          where: { slug: cat.slug },
          update: {},
          create: cat,
        });
      }

      categories = await prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      });
    }

    return categories;
  }
}
