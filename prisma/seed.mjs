import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  {
    name: 'Makanan Berat',
    slug: 'makanan-berat',
    description: 'Nasi, olahan ayam, mie, lauk pauk, dan menu kenyang harian',
    sortOrder: 1,
  },
  {
    name: 'Minuman Segar & Kopi',
    slug: 'minuman-segar-kopi',
    description: 'Es teh, kopi lokal, jus buah, dan minuman segar UMKM',
    sortOrder: 2,
  },
  {
    name: 'Camilan & Gorengan',
    slug: 'camilan-gorengan',
    description: 'Gorengan renyah, keripik, jajanan pasar, dan snack ringan',
    sortOrder: 3,
  },
  {
    name: 'Kuliner Tradisional',
    slug: 'kuliner-tradisional',
    description: 'Masakan khas nusantara dan resep otentik warisan keluarga',
    sortOrder: 4,
  },
  {
    name: 'Kue & Roti Rumahan',
    slug: 'kue-roti-rumahan',
    description: 'Kue basah tradisional, brownies, donat, dan bakery buatan rumah',
    sortOrder: 5,
  },
  {
    name: 'Paket Hemat UMKM',
    slug: 'paket-hemat-umkm',
    description: 'Paket makan siang hemat dan bundling ekonomis ramah kantong',
    sortOrder: 6,
  },
];

async function main() {
  console.log('🌱 Seeding initial ShaFood categories...');
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    console.log(`   ✓ Category: ${cat.name} (${cat.slug})`);
  }
  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
