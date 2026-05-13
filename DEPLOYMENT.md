# Deployment Guide

Panduan ini menjelaskan deployment local Docker dan staging untuk Inventory System.

## Komponen

- `postgres`: PostgreSQL 16
- `api`: NestJS API
- `web`: Next.js frontend

File terkait:

- `apps/api/Dockerfile`
- `apps/web/Dockerfile`
- `docker-compose.yml`
- `docker-compose.staging.yml`
- `.env.example`

## Environment

Salin root env example:

```bash
cp .env.example .env
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

Isi minimal untuk local:

```env
COMPOSE_PROJECT_NAME=ims
POSTGRES_DB=inventory_system
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_PORT=5432

API_PORT=4000
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/inventory_system?schema=public
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000
JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=1d

WEB_PORT=3000
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_TELEMETRY_DISABLED=1
```

Untuk staging, ganti nilai berikut:

```env
COMPOSE_PROJECT_NAME=ims-staging
POSTGRES_DB=inventory_system_staging
POSTGRES_USER=postgres
POSTGRES_PASSWORD=<password-kuat>
POSTGRES_PORT=5432

API_PORT=4000
DATABASE_URL=postgresql://postgres:<password-kuat>@postgres:5432/inventory_system_staging?schema=public
CORS_ORIGIN=https://staging.example.com
JWT_SECRET=<secret-panjang-random>
JWT_EXPIRES_IN=1d

WEB_PORT=3000
NEXT_PUBLIC_API_URL=https://api-staging.example.com
NEXT_TELEMETRY_DISABLED=1
```

Catatan:

- `DATABASE_URL` di container harus memakai host `postgres`, bukan `localhost`.
- `NEXT_PUBLIC_API_URL` dipakai saat build frontend. Jika URL API staging berubah, rebuild image web.
- Jangan commit file `.env`.
- Jangan gunakan `JWT_SECRET=change-this-secret` untuk staging/production.

## Build Backend

Build image API:

```bash
docker compose build api
```

Build dengan compose staging:

```bash
docker compose -f docker-compose.staging.yml build api
```

Build backend tanpa Docker:

```bash
pnpm --filter @inventory/api build
```

## Build Frontend

Build image web:

```bash
docker compose build web
```

Build dengan compose staging:

```bash
docker compose -f docker-compose.staging.yml build web
```

Build frontend tanpa Docker:

```bash
pnpm --filter @inventory/web build
```

Catatan: frontend Next.js membaca `NEXT_PUBLIC_API_URL` saat build. Untuk staging, pastikan `.env` sudah berisi URL API staging sebelum build image web.

## Local Docker

Untuk local, `docker-compose.yml` menjalankan PostgreSQL, migration, seed admin awal, API, dan web dalam satu command.

```bash
docker compose up --build
```

Atau:

```bash
pnpm docker:up
```

URL local:

```text
Frontend: http://localhost:3000
Backend:  http://localhost:4000
Swagger:  http://localhost:4000/docs
Database: localhost:5432
```

Akun seed:

```text
email: admin@example.com
password: password123
role: PUSAT
```

Hentikan container:

```bash
docker compose down
```

Hapus data local:

```bash
docker compose down -v
```

## Staging Docker

Staging memakai `docker-compose.staging.yml`.

Compose staging tidak menjalankan migration dan seed otomatis pada setiap start. Jalankan migration dan seed secara eksplisit agar deployment lebih terkontrol.

### 1. Build Image

```bash
docker compose -f docker-compose.staging.yml build
```

Atau:

```bash
pnpm docker:staging:up
```

`docker:staging:up` akan build dan menjalankan service. Untuk deploy pertama kali, lebih aman menjalankan PostgreSQL dulu, migrate, seed, lalu start semua service seperti langkah berikut.

### 2. Jalankan PostgreSQL

```bash
docker compose -f docker-compose.staging.yml up -d postgres
```

### 3. Migrate Database Staging

```bash
docker compose -f docker-compose.staging.yml run --rm api corepack pnpm --filter @inventory/api exec prisma migrate deploy
```

Atau:

```bash
pnpm docker:staging:migrate
```

Command ini menjalankan semua migration Prisma yang belum diterapkan ke database staging.

### 4. Seed Admin Awal

```bash
docker compose -f docker-compose.staging.yml run --rm api corepack pnpm --filter @inventory/api prisma:seed
```

Atau:

```bash
pnpm docker:staging:seed
```

Seed membuat akun awal:

```text
email: admin@example.com
password: password123
role: PUSAT
```

Setelah login pertama di staging, segera ganti password atau buat akun pusat baru yang aman, lalu nonaktifkan akun seed jika diperlukan.

### 5. Jalankan API dan Web

```bash
docker compose -f docker-compose.staging.yml up -d api web
```

Atau jalankan semua service:

```bash
docker compose -f docker-compose.staging.yml up -d
```

Cek status:

```bash
docker compose -f docker-compose.staging.yml ps
```

Cek logs:

```bash
docker compose -f docker-compose.staging.yml logs -f
```

Atau:

```bash
pnpm docker:staging:logs
```

## Production/Staging Migration Tanpa Docker

Jika API dijalankan di platform lain, jalankan migration dengan `DATABASE_URL` production/staging.

Bash:

```bash
DATABASE_URL="postgresql://user:password@host:5432/inventory_system_staging?schema=public" \
pnpm --filter @inventory/api exec prisma migrate deploy
```

PowerShell:

```powershell
$env:DATABASE_URL="postgresql://user:password@host:5432/inventory_system_staging?schema=public"
pnpm --filter @inventory/api exec prisma migrate deploy
```

Seed:

```bash
pnpm --filter @inventory/api prisma:seed
```

## Deployment Checklist

Sebelum deploy staging:

```bash
pnpm lint
pnpm build
pnpm test
pnpm test:e2e:api
```

Checklist env:

- `POSTGRES_PASSWORD` sudah kuat.
- `DATABASE_URL` mengarah ke database staging.
- `JWT_SECRET` sudah random dan panjang.
- `CORS_ORIGIN` hanya origin frontend staging.
- `NEXT_PUBLIC_API_URL` mengarah ke API staging.
- File `.env` tidak di-commit.

Checklist deploy:

1. Build image API dan web.
2. Jalankan PostgreSQL.
3. Jalankan `prisma migrate deploy`.
4. Jalankan seed admin awal jika database baru.
5. Jalankan API dan web.
6. Cek `/docs` di API.
7. Login ke web.
8. Buat akun cabang untuk operasional.

## Troubleshooting

Jika API gagal start:

- Cek `JWT_SECRET` sudah ada.
- Cek `DATABASE_URL` memakai host `postgres` untuk Docker.
- Cek migration sudah dijalankan.
- Cek logs: `docker compose -f docker-compose.staging.yml logs -f api`.

Jika web tidak bisa login:

- Cek `NEXT_PUBLIC_API_URL` saat build web.
- Cek `CORS_ORIGIN` di API mengizinkan URL web.
- Cek API bisa diakses dari browser atau reverse proxy.

Jika database kosong:

- Jalankan migration.
- Jalankan seed.
- Cek volume Docker yang digunakan benar.
