# Inventory API

Backend Inventory System memakai NestJS, Prisma, PostgreSQL, JWT authentication, Swagger/OpenAPI, dan ExcelJS untuk export laporan.

## Lokasi

```text
apps/api
```

## Prasyarat

- Node.js 20 atau lebih baru
- pnpm 10
- PostgreSQL

Install dependency dari root monorepo:

```bash
pnpm install
```

## Environment

Salin env example:

```bash
cp apps/api/.env.example apps/api/.env
```

PowerShell:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
```

Isi env yang dibutuhkan:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory_system?schema=public
PORT=4000
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000
JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=1d
```

Keterangan:

- `DATABASE_URL`: koneksi PostgreSQL untuk Prisma.
- `PORT`: port API, default `4000`.
- `CORS_ORIGIN`: daftar origin frontend yang diizinkan, pisahkan dengan koma.
- `JWT_SECRET`: secret untuk sign dan verify access token. Wajib diisi.
- `JWT_EXPIRES_IN`: masa berlaku JWT, contoh `1d`, `8h`, atau `60m`.

## Database Migration

Jalankan migration dari root:

```bash
pnpm prisma:migrate
```

Atau langsung ke package API:

```bash
pnpm --filter @inventory/api prisma:migrate
```

Generate Prisma Client:

```bash
pnpm prisma:generate
```

## Seed Akun Awal

Jalankan seed:

```bash
pnpm prisma:seed
```

Akun awal:

```text
email: admin@example.com
password: password123
role: PUSAT
```

Akun ini adalah akun pusat/viewer lintas cabang. Untuk operasional cabang, buat user role `CABANG` melalui endpoint/menu `Users`.

## Menjalankan API

Dari root:

```bash
pnpm dev:api
```

Dari folder `apps/api`:

```bash
pnpm dev
```

URL:

```text
API:     http://localhost:4000
Swagger: http://localhost:4000/docs
```

## Authentication

Login:

```http
POST /auth/login
```

Body:

```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

Response:

```json
{
  "accessToken": "jwt-token",
  "user": {
    "id": "...",
    "name": "Admin Pusat",
    "email": "admin@example.com",
    "role": "PUSAT",
    "status": "ACTIVE"
  }
}
```

Gunakan token pada endpoint protected:

```http
Authorization: Bearer <accessToken>
```

## Role Access

- `PUSAT`: read/monitor semua cabang, membuat user cabang.
- `CABANG`: mengelola data dan stok milik cabangnya sendiri.

Endpoint write inventory seperti create kategori, supplier, item, dan transaksi stok hanya untuk `CABANG`.

## Endpoint Utama

Kategori:

```text
GET    /categories?search=&page=1&limit=10
POST   /categories
PATCH  /categories/:id
DELETE /categories/:id
```

Supplier:

```text
GET    /suppliers?search=&page=1&limit=10
POST   /suppliers
PATCH  /suppliers/:id
DELETE /suppliers/:id
```

Barang:

```text
GET    /items?search=&status=&categoryId=&supplierId=&page=1&limit=10
GET    /items/:id
POST   /items
PATCH  /items/:id
DELETE /items/:id
```

Stok:

```text
POST /stock/in
POST /stock/out
POST /stock/adjustment
GET  /stock/transactions?page=1&limit=10&type=&itemId=&dateFrom=&dateTo=&search=
```

Dashboard dan analytics:

```text
GET /dashboard/summary
GET /analytics/stock?periodDays=30&categoryId=&branchId=&search=
```

Laporan:

```text
GET /reports/current-stock
GET /reports/stock-transactions?dateFrom=&dateTo=&branchId=
GET /reports/current-stock/export-excel
GET /reports/stock-transactions/export-excel
```

User dan cabang:

```text
GET    /users
GET    /users/:id
POST   /users
PATCH  /users/:id
DELETE /users/:id

GET /branches
GET /branches/me
```

## Contoh Payload

Tambah barang:

```json
{
  "code": "ITEM-001",
  "name": "Kertas A4",
  "categoryId": "category-id",
  "supplierId": "supplier-id",
  "unit": "pcs",
  "currentStock": 0,
  "minimumStock": 10,
  "targetStockDays": 30,
  "leadTimeDays": 7,
  "purchasePrice": 45000,
  "sellingPrice": null,
  "status": "ACTIVE"
}
```

Stok masuk:

```json
{
  "itemId": "item-id",
  "quantity": 100,
  "transactionDate": "2026-05-13T00:00:00.000Z",
  "sourceOrDestination": "PT Supplier",
  "notes": "Pembelian awal"
}
```

Stok keluar:

```json
{
  "itemId": "item-id",
  "quantity": 30,
  "transactionDate": "2026-05-13T01:00:00.000Z",
  "sourceOrDestination": "Outlet",
  "notes": "Distribusi"
}
```

Penyesuaian stok:

```json
{
  "itemId": "item-id",
  "newStock": 70,
  "transactionDate": "2026-05-13T02:00:00.000Z",
  "notes": "Hasil stok opname"
}
```

## Test

Unit test:

```bash
pnpm test:api
```

E2E test:

```bash
cp apps/api/.env.test.example apps/api/.env.test
pnpm --filter @inventory/api prisma:migrate:test
pnpm test:e2e:api
```

PowerShell:

```powershell
Copy-Item apps/api/.env.test.example apps/api/.env.test
pnpm --filter @inventory/api prisma:migrate:test
pnpm test:e2e:api
```

## Build

```bash
pnpm --filter @inventory/api build
```

Output build ada di:

```text
apps/api/dist
```
