# ShaFood — Deployment & Production Hardening Guide

Dokumentasi ini berisi panduan komprehensif untuk deployment aplikasi **ShaFood MVP** ke **Vercel** (Full-Stack Next.js App Router + Serverless Route Handlers) terhubung dengan **Supabase PostgreSQL** dan **Supabase Storage**.

---

## 1. Arsitektur Infrastruktur Produksi

| Komponen | Penyedia Layanan | Deskripsi |
|---|---|---|
| **Aplikasi Web & Backend API** | **Vercel** | Next.js 14 App Router, Material UI (MUI), Serverless Route Handlers (`/api/v1/*`), Edge Middleware |
| **Database Relasional** | **Supabase PostgreSQL** | PostgreSQL terkelola dengan Connection Pooler (PgBouncer) & Point-in-time Recovery |
| **Object Storage (Media)** | **Supabase Storage** | CDN terdistribusi untuk logo toko, banner, dan foto produk UMKM (`shafood-media`) |
| **Kanal Pemesanan** | **WhatsApp Click-to-Chat** | Direct handoff via `wa.me/62...` dengan snapshot rincian pesanan tanpa pihak ketiga |

---

## 2. Persiapan Database (Supabase PostgreSQL)

### 2.1 Buat Proyek Supabase
1. Masuk ke [Supabase Dashboard](https://supabase.com).
2. Buat proyek baru (pilih region terdekat dengan target pengguna, misal: **Singapore / `ap-southeast-1`**).
3. Simpan kata sandi database (`[YOUR-PASSWORD]`) di password manager yang aman.

### 2.2 Dapatkan Koneksi Database (Prisma Optimized)
Buka menu **Project Settings > Database > Connection String**:
- **Connection Pooling (Port 6543)** — Gunakan untuk `DATABASE_URL` (Serverless runtime):
  ```env
  DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
  ```
- **Direct Connection (Port 5432)** — Gunakan untuk `DIRECT_URL` (Migrasi schema Prisma):
  ```env
  DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"
  ```

### 2.3 Buat Storage Bucket Media
1. Buka menu **Storage** di Supabase Dashboard.
2. Buat bucket baru dengan nama: `shafood-media`.
3. Atur opsi:
   - **Public Bucket**: `ON` (agar foto menu makanan dan profil toko dapat di-load cepat via CDN).
   - **File size limit**: `2MB` per gambar (disarankan JPEG, PNG, WebP).
4. Catat URL project dan Service Role Key dari **Project Settings > API**:
   - `SUPABASE_URL`: `https://[PROJECT-REF].supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY`: `eyJhbGciOi...` (rahasia server-side saja).

---

## 3. Deployment ke Vercel

### 3.1 Hubungkan Repositori GitHub
1. Pastikan kode ShaFood telah di-push ke GitHub repository.
2. Masuk ke [Vercel Dashboard](https://vercel.com) dan klik **Add New Project**.
3. Import repository GitHub **ShaFood**.

### 3.2 Konfigurasi Build & Output Settings
- **Framework Preset**: `Next.js`
- **Root Directory**: `./`
- **Build Command**: `next build` (script `postinstall` di `package.json` akan otomatis menjalankan `prisma generate`).
- **Install Command**: `npm install`

### 3.3 Konfigurasi Environment Variables di Vercel
Tambahkan variabel lingkungan berikut di tab **Environment Variables**:

| Variable Name | Environment | Contoh / Keterangan |
|---|---|---|
| `DATABASE_URL` | Production, Preview | Koneksi Pooling Supabase (port 6543, `?pgbouncer=true`) |
| `DIRECT_URL` | Production, Preview | Koneksi Langsung Supabase (port 5432) |
| `JWT_ACCESS_SECRET` | Production, Preview | String acak aman minimal 32 karakter (misal: generate via `openssl rand -base64 32`) |
| `JWT_REFRESH_SECRET` | Production, Preview | String acak aman terpisah minimal 32 karakter |
| `SUPABASE_URL` | Production, Preview | `https://[PROJECT-REF].supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview | Supabase service-role secret key (Server-only) |
| `SUPABASE_STORAGE_BUCKET` | Production, Preview | `shafood-media` |
| `NEXT_PUBLIC_APP_URL` | Production, Preview | URL domain Vercel (misal: `https://shafood.vercel.app`) |

> [!IMPORTANT]
> Jangan pernah mempublikasikan `SUPABASE_SERVICE_ROLE_KEY`, `JWT_ACCESS_SECRET`, atau kredensial database ke variabel berawalan `NEXT_PUBLIC_`.

---

## 4. Eksekusi Migrasi Database & Seeding Awal

Jalankan perintah migrasi Prisma pada database production melalui terminal lokal yang terhubung ke kredensial Supabase produksi:

```bash
# 1. Jalankan migrasi Prisma ke database Supabase
npx prisma migrate deploy

# 2. (Opsional) Jalankan seeding kategori produk awal
npx tsx prisma/seed.ts
```

Alternatif via Vercel Build Step:
Anda dapat mengatur build command di `package.json` jika ingin migrasi otomatis saat deployment:
```json
"build": "prisma migrate deploy && next build"
```

---

## 5. Verifikasi Smoke Test Pasca-Deployment

Setelah Vercel menyelesaikan proses build dan deploy, lakukan checklist verifikasi berikut:

1. **Pemeriksaan Health API**:
   - Buka `https://shafood.vercel.app/api/v1/health`
   - Pastikan response mengembalikan: `{"success":true,"message":"ShaFood API is healthy",...}`
2. **Onboarding Merchant**:
   - Register akun merchant baru.
   - Buat toko, periksa auto-generation slug toko (misal: `dapur-nusa`).
   - Atur nomor WhatsApp (pastikan format otomatis dinormalisasi ke `628...`).
   - Ubah status toko ke `PUBLISHED`.
3. **Katalog Produk**:
   - Tambah produk dengan harga desimal-safe (misal: Rp25.000) dan stok.
   - Verifikasi produk muncul di halaman toko publik.
4. **Alamat Pelanggan & Discovery**:
   - Register akun pelanggan.
   - Simpan alamat pengiriman utama (Kota dan Kecamatan).
   - Buka halaman utama marketplace: verifikasi toko di kecamatan yang sama mendapatkan prioritas peringkat pertama (Tier 1).
   - Verifikasi toko di kota lain tetap dapat ditemukan (Tier 3 - non-hiding rule).
5. **Keranjang & Konflik Toko**:
   - Masukkan 2 produk dari Toko A ke keranjang.
   - Coba masukkan produk dari Toko B: pastikan muncul dialog konfirmasi konflik `CART_STORE_MISMATCH`.
6. **Checkout & Handoff WhatsApp**:
   - Buat pesanan (Order Intent).
   - Periksa tombol "Kirim Pesanan via WhatsApp".
   - Klik link WhatsApp dan verifikasi pesan pre-filled terisi lengkap dengan rincian nama toko, nomor pesanan, daftar produk multiline, total Rupiah, dan alamat pengiriman pelanggan.
   - Pastikan aplikasi **tidak pernah** otomatis menandai pesanan sebagai `PAID` atau `CONFIRMED`.

---

## 6. Prosedur Maintenance & Operasional

### 6.1 Backup Database
Supabase secara otomatis melakukan backup harian. Untuk backup manual sewaktu-waktu:
```bash
pg_dump --clean --if-exists "postgresql://postgres:[PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres" > shafood_backup_$(date +%Y%m%d).sql
```

### 6.2 Audit Log & Moderasi Toko
- Admin dapat memantau aktivitas sistem di `/admin/dashboard`.
- Toko yang melanggar aturan dapat diubah statusnya menjadi `SUSPENDED` melalui endpoint admin atau UI, yang seketika mencegah checkout baru bagi toko tersebut.
- Riwayat order intent menyimpan snapshot permanen (`order_items`, `address_snapshot`) yang tidak akan berubah meskipun harga katalog atau profil pelanggan diubah di kemudian hari.
