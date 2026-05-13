# Inventory System

Inventory System adalah monorepo TypeScript untuk mengelola data barang, kategori, supplier, stok masuk, stok keluar, penyesuaian stok, riwayat transaksi, dashboard, analisis stok, dan laporan.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS
- Backend: NestJS, TypeScript
- Database: PostgreSQL
- ORM: Prisma
- Package manager: pnpm
- Export laporan: ExcelJS

## Struktur Project

```text
apps/
  api/   # NestJS API + Prisma
  web/   # Next.js admin dashboard
docs/
  USER_GUIDE_ADMIN.md
  USER_GUIDE_VIEWER.md
```

Dokumentasi detail:

- [API README](apps/api/README.md)
- [Web README](apps/web/README.md)
- [Deployment Guide](DEPLOYMENT.md)
- [User Guide Admin Cabang](docs/USER_GUIDE_ADMIN.md)
- [User Guide Viewer Pusat](docs/USER_GUIDE_VIEWER.md)
- [Test Plan](TEST_PLAN.md)
- [Security Checklist](SECURITY_CHECKLIST.md)
- [Performance Notes](PERFORMANCE_NOTES.md)

## Prasyarat

- Node.js 20 atau lebih baru
- pnpm 10
- PostgreSQL 16 atau kompatibel

Aktifkan pnpm via Corepack jika belum tersedia:

```bash
corepack enable
corepack prepare pnpm@10.11.0 --activate
```

Jika command `pnpm` belum tersedia di PATH, gunakan `corepack pnpm <command>`.

## Setup Local Development

1. Install dependency:

```bash
pnpm install
```

2. Salin environment file:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

PowerShell:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
```

3. Sesuaikan `apps/api/.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory_system?schema=public
PORT=4000
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000
JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=1d
```

4. Sesuaikan `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

5. Jalankan migration database:

```bash
pnpm prisma:migrate
```

6. Seed akun awal:

```bash
pnpm prisma:seed
```

Akun awal:

```text
email: admin@example.com
password: password123
role: PUSAT
```

7. Jalankan backend dan frontend:

```bash
pnpm dev
```

URL local:

```text
Frontend: http://localhost:3000
Backend:  http://localhost:4000
Swagger:  http://localhost:4000/docs
```

## Menjalankan Terpisah

Backend saja:

```bash
pnpm dev:api
```

Frontend saja:

```bash
pnpm dev:web
```

## Menjalankan Dengan Docker

Docker Compose menjalankan PostgreSQL, API, dan web. API otomatis menjalankan migration deploy dan seed saat container start.

```bash
docker compose up --build
```

Atau:

```bash
pnpm docker:up
```

URL Docker:

```text
Frontend: http://localhost:3000
Backend:  http://localhost:4000
Swagger:  http://localhost:4000/docs
Database: localhost:5432
```

Hentikan container:

```bash
pnpm docker:down
```

Hapus data database Docker:

```bash
docker compose down -v
```

## Konsep Role

Sistem saat ini memakai dua role:

- `CABANG`: admin operasional cabang. Mengelola kategori, supplier, barang, stok masuk, stok keluar, penyesuaian stok, riwayat, laporan, dan analisis untuk cabangnya sendiri.
- `PUSAT`: viewer/monitoring pusat. Melihat data lintas cabang, dashboard pusat, laporan, analisis, dan membuat akun cabang.

Catatan penamaan:

- Guide admin mengacu ke user `CABANG`.
- Guide viewer mengacu ke user `PUSAT`.

## Cara Login

1. Buka `http://localhost:3000/login`.
2. Masukkan email dan password.
3. Klik `Login`.
4. Setelah berhasil, user diarahkan ke dashboard.

Akun awal setelah seed:

```text
email: admin@example.com
password: password123
role: PUSAT
```

Untuk membuat akun cabang, login sebagai `PUSAT`, buka menu `User`, lalu buat user dengan role `CABANG` beserta informasi cabangnya.

## Workflow Operasional Singkat

Admin cabang (`CABANG`):

1. Login memakai akun cabang.
2. Buat kategori di menu `Kategori`.
3. Buat supplier di menu `Supplier`.
4. Buat barang di menu `Barang`.
5. Tambah stok lewat menu `Stok Masuk`.
6. Kurangi stok lewat menu `Stok Keluar`.
7. Koreksi stok fisik lewat menu `Penyesuaian Stok`.
8. Pantau transaksi di menu `Riwayat Stok`.
9. Pantau rekomendasi di menu `Analisis Stok`.
10. Lihat dan export laporan di menu `Laporan`.

Viewer pusat (`PUSAT`):

1. Login memakai akun pusat.
2. Pantau ringkasan cabang di dashboard.
3. Lihat barang, transaksi, analisis, dan laporan lintas cabang.
4. Buat akun cabang melalui menu `User`.

## Script Penting

```bash
pnpm dev                         # menjalankan apps/web dan apps/api
pnpm dev:web                     # frontend saja
pnpm dev:api                     # backend saja
pnpm build                       # build semua app
pnpm lint                        # lint semua app
pnpm test                        # unit test yang tersedia
pnpm test:api                    # unit test backend
pnpm test:e2e:api                # e2e test backend
pnpm prisma:generate             # generate Prisma Client
pnpm prisma:migrate              # migration database local
pnpm prisma:seed                 # seed akun awal
pnpm docker:up                   # jalankan Docker Compose
pnpm docker:down                 # hentikan Docker Compose
pnpm docker:logs                 # lihat logs Docker Compose
pnpm docker:staging:up           # build dan jalankan compose staging
pnpm docker:staging:migrate      # migrate database staging via Docker
pnpm docker:staging:seed         # seed admin awal staging via Docker
pnpm docker:staging:logs         # lihat logs compose staging
```

## Testing

Unit test backend:

```bash
pnpm test:api
```

E2E test backend memakai database test terpisah. Salin env test:

```bash
cp apps/api/.env.test.example apps/api/.env.test
```

PowerShell:

```powershell
Copy-Item apps/api/.env.test.example apps/api/.env.test
```

Jalankan migration test:

```bash
pnpm --filter @inventory/api prisma:migrate:test
```

Jalankan e2e:

```bash
pnpm test:e2e:api
```

## Endpoint Utama

Swagger tersedia di:

```text
http://localhost:4000/docs
```

Endpoint ringkas:

```text
POST /auth/login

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

POST /stock/in
POST /stock/out
POST /stock/adjustment
GET  /stock/transactions

GET /dashboard/summary
GET /analytics/stock
GET /reports/current-stock
GET /reports/stock-transactions
GET /reports/current-stock/export-excel
GET /reports/stock-transactions/export-excel
```

Semua endpoint bisnis membutuhkan Bearer token JWT.

## Catatan Stok

- `currentStock` hanya boleh berubah lewat transaksi stok.
- `Stok Masuk` menambah stok.
- `Stok Keluar` mengurangi stok dan akan gagal jika quantity melebihi stok saat ini.
- `Penyesuaian Stok` mengubah stok ke nilai final `newStock`.
- Delete barang adalah soft delete dengan mengubah status menjadi `INACTIVE`.

## Sebelum Push

```bash
pnpm lint
pnpm build
pnpm test
pnpm test:e2e:api
git status
```
