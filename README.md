# Inventory System

Monorepo TypeScript untuk inventory system.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS
- Backend: NestJS, TypeScript
- Database: PostgreSQL
- ORM: Prisma
- Package manager: pnpm

## Struktur

```text
apps/
  web/
  api/
```

## Prasyarat

- Node.js 20 atau lebih baru
- pnpm 10
- PostgreSQL

Jika pnpm belum tersedia:

```bash
corepack enable
corepack prepare pnpm@10.11.0 --activate
```

Jika shim `pnpm` belum ada di PATH, gunakan format `corepack pnpm <command>`, misalnya `corepack pnpm install`.

## Setup Local Development

1. Install dependencies:

```bash
pnpm install
```

2. Salin file environment:

```bash
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
```

PowerShell:

```powershell
Copy-Item apps/web/.env.example apps/web/.env.local
Copy-Item apps/api/.env.example apps/api/.env
```

3. Sesuaikan `DATABASE_URL` di `apps/api/.env`.

4. Jalankan migration database:

```bash
pnpm prisma:migrate
```

5. Jalankan seed admin awal:

```bash
pnpm prisma:seed
```

Admin awal:

```text
email: admin@example.com
password: password123
role: PUSAT
```

6. Jalankan frontend dan backend:

```bash
pnpm dev
```

Frontend berjalan di `http://localhost:3000`.
Backend berjalan di `http://localhost:4000`.
Swagger/OpenAPI backend tersedia di `http://localhost:4000/docs`.

Jika memakai Docker, jangan jalankan `pnpm dev` bersamaan karena port `3000` akan dipakai oleh container web. Untuk Docker cukup buka `http://localhost:3000`.

## Menjalankan dengan Docker

Docker Compose akan menjalankan PostgreSQL, API, dan web. API otomatis menjalankan `prisma migrate deploy` dan seed admin awal saat container start.

```bash
docker compose up --build
```

Atau lewat script pnpm:

```bash
pnpm docker:up
```

URL:

```text
Frontend: http://localhost:3000
Backend:  http://localhost:4000
Swagger:  http://localhost:4000/docs
Database: localhost:5432
```

Jika browser sempat terbuka di `http://localhost:3001`, tutup tab itu dan buka ulang `http://localhost:3000`. Script dev frontend sekarang dibuat ketat ke port `3000`; kalau port tersebut sedang dipakai, script akan berhenti dengan pesan error, bukan pindah diam-diam ke `3001`.

Akun awal:

```text
email: admin@example.com
password: password123
role: PUSAT
```

Untuk menghentikan container:

```bash
docker compose down
```

Untuk menghapus data database juga:

```bash
docker compose down -v
```

## Script

```bash
pnpm dev        # menjalankan apps/web dan apps/api
pnpm dev:web    # menjalankan frontend saja
pnpm dev:api    # menjalankan backend saja
pnpm build      # build semua app
pnpm lint       # lint semua app
pnpm docker:up  # build dan jalankan Docker Compose
pnpm docker:down # hentikan Docker Compose
pnpm docker:logs # lihat log Docker Compose
pnpm prisma:generate # generate Prisma Client
pnpm prisma:migrate  # jalankan migration Prisma
pnpm prisma:seed     # seed user admin awal
```

## Database

Schema Prisma ada di `apps/api/prisma/schema.prisma`.
Migration ada di `apps/api/prisma/migrations`.

Urutan setup database lokal:

```bash
pnpm prisma:migrate
pnpm prisma:seed
```

Untuk membuat migration setelah menambahkan model:

```bash
pnpm --filter @inventory/api prisma migrate dev --name nama_migration
```

## Authentication

Endpoint login tersedia di `POST /auth/login`.

Request:

```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

Response mengembalikan `accessToken` dan data user tanpa field `password`. Hanya user dengan status `ACTIVE` yang bisa login.

Pastikan `apps/api/.env` memiliki konfigurasi JWT:

```env
JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=1d
```

## Konsep Role dan Cabang

Sistem memakai 2 role:

- `PUSAT`: memantau semua cabang, melihat dashboard, stok, transaksi, analytics, laporan, dan membuat akun cabang.
- `CABANG`: mengelola data cabangnya sendiri, termasuk kategori, supplier, barang, stok masuk, stok keluar, dan penyesuaian stok.

Data operasional seperti kategori, supplier, barang, dan transaksi stok selalu terikat ke `branchId`.
Migration multi-cabang akan memetakan data lama ke `Cabang Utama`; role lama `ADMIN` dipetakan ke `PUSAT`, sedangkan `VIEWER` dipetakan ke `CABANG`.

## Workflow Sistem

Alur utama aplikasi saat ini:

1. `PUSAT` login memakai akun awal `admin@example.com`.
2. `PUSAT` membuka menu `User Cabang` untuk membuat akun cabang.
3. Saat membuat akun cabang, `PUSAT` mengisi data user dan data cabang seperti kode cabang, nama cabang, telepon, dan alamat.
4. User `CABANG` login memakai akun yang dibuat oleh `PUSAT`.
5. `CABANG` mengelola data master cabangnya sendiri:
   - kategori barang
   - supplier
   - barang
6. `CABANG` mencatat transaksi stok:
   - `Stok Masuk` untuk menambah stok
   - `Stok Keluar` untuk mengurangi stok
   - `Penyesuaian Stok` untuk koreksi stok fisik
7. Semua transaksi stok akan tercatat di `Riwayat Stok`.
8. Dashboard dan analytics membaca data transaksi untuk menampilkan stok kosong, stok rendah, transaksi hari ini, slow moving, dan rekomendasi restock.
9. `PUSAT` memantau semua cabang melalui dashboard, riwayat stok, analytics, laporan, dan data barang lintas cabang.
10. `CABANG` hanya melihat dan mengelola data milik cabangnya sendiri.

Rumus awal rekomendasi restock:

```text
target kebutuhan = averageDailyUsage x (targetHariStok + leadTimeRestock)
rekomendasi = max(minimumStock, target kebutuhan) - currentStock
```

Jika belum ada transaksi `Stok Keluar` pada periode 7/30/90 hari, `averageDailyUsage` bernilai `0`. Dalam kondisi itu rekomendasi restock hanya muncul jika `currentStock` berada di bawah `minimumStock`.

Field penting di barang:

- `Unit`: satuan barang, misalnya `pcs`, `box`, `pack`, `dus`, `kg`, `liter`, dan lainnya.
- `Minimum Stock`: batas stok minimum untuk peringatan stok rendah.
- `Target Hari Stok`: jumlah hari stok aman yang ingin disiapkan.
- `Lead Time Restock`: estimasi lama barang datang setelah cabang melakukan order.
- `Harga Beli/Modal`: opsional, dipakai untuk nilai persediaan atau modal gudang.
- `Harga Jual`: opsional, bisa dikosongkan jika sistem hanya dipakai untuk gudang internal.

## Workflow Development

Workflow development lokal:

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm prisma:migrate
pnpm prisma:seed
pnpm dev
```

Workflow Docker:

```bash
docker compose up --build
```

Sebelum push perubahan:

```bash
pnpm lint
pnpm build
git status
git add .
git commit -m "pesan commit"
git push
```

## Inventory API

Endpoint kategori, supplier, dan item membutuhkan Bearer token JWT.

- `PUSAT`: bisa read/list semua cabang.
- `CABANG`: bisa read/list dan mengelola data cabangnya sendiri.

Endpoint dasar:

```text
GET    /categories
POST   /categories
PATCH  /categories/:id
DELETE /categories/:id

GET    /suppliers
POST   /suppliers
PATCH  /suppliers/:id
DELETE /suppliers/:id

GET    /items
GET    /items/:id
POST   /items
PATCH  /items/:id
DELETE /items/:id
```

List item mendukung query `search`, `status`, `categoryId`, `supplierId`, `page`, dan `limit`. Delete item adalah soft delete dengan mengubah status menjadi `INACTIVE`.

Endpoint stok:

```text
POST /stock/in
POST /stock/out
POST /stock/adjustment
GET  /stock/transactions
```

`POST /stock/adjustment` menggunakan `newStock` sebagai nilai stok final. List transaksi stok mendukung query `page`, `limit`, `itemId`, `type`, `dateFrom`, `dateTo`, dan `search`.

Endpoint user cabang:

```text
GET    /users
GET    /users/:id
POST   /users
PATCH  /users/:id
DELETE /users/:id
```

Endpoint user hanya bisa diakses `PUSAT`. Saat membuat user `CABANG`, kirim data cabang seperti `branchCode`, `branchName`, `branchPhone`, dan `branchAddress`. `DELETE /users/:id` melakukan nonaktifkan akun dengan mengubah status menjadi `INACTIVE`.

Endpoint cabang:

```text
GET /branches
GET /branches/me
```

`PUSAT` melihat semua cabang. `CABANG` hanya melihat cabangnya sendiri.

Endpoint dashboard:

```text
GET /dashboard/summary
```

Endpoint ini bisa diakses `PUSAT` dan `CABANG`, lalu mengembalikan total item aktif, jumlah low stock, jumlah stok kosong, transaksi hari ini, 10 transaksi terbaru, dan 10 item low stock. `PUSAT` melihat agregasi semua cabang dan ringkasan stok per cabang, sedangkan `CABANG` hanya melihat data cabangnya sendiri.

Endpoint analytics stok:

```text
GET /analytics/stock?periodDays=30
```

Endpoint ini bisa diakses `PUSAT` dan `CABANG`. Query yang didukung: `periodDays`, `categoryId`, `branchId`, dan `search`. `branchId` hanya berguna untuk `PUSAT`; `CABANG` tetap dibatasi ke cabangnya sendiri. Status analytics: `EMPTY`, `CRITICAL`, `LOW`, `SAFE`, dan `SLOW_MOVING`.

Endpoint laporan:

```text
GET /reports/current-stock
GET /reports/stock-transactions
GET /reports/current-stock/export-excel
GET /reports/stock-transactions/export-excel
```

Semua endpoint laporan membutuhkan Bearer token JWT. `PUSAT` bisa melihat semua cabang atau filter `branchId`; `CABANG` hanya melihat data cabangnya sendiri. Laporan transaksi stok mendukung query `dateFrom`, `dateTo`, dan `branchId`; endpoint export mengembalikan file Excel `.xlsx`.
