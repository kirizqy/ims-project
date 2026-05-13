# Inventory Web

Frontend Inventory System memakai Next.js App Router, TypeScript, Tailwind CSS, shadcn-style components, lucide-react, React Hook Form, dan Zod.

## Lokasi

```text
apps/web
```

## Prasyarat

- Node.js 20 atau lebih baru
- pnpm 10
- API berjalan di `http://localhost:4000`

Install dependency dari root monorepo:

```bash
pnpm install
```

## Environment

Salin env example:

```bash
cp apps/web/.env.example apps/web/.env.local
```

PowerShell:

```powershell
Copy-Item apps/web/.env.example apps/web/.env.local
```

Isi env:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Keterangan:

- `NEXT_PUBLIC_API_URL`: base URL backend NestJS yang dipakai frontend untuk request API.

## Menjalankan Frontend

Dari root:

```bash
pnpm dev:web
```

Dari folder `apps/web`:

```bash
pnpm dev
```

URL:

```text
http://localhost:3000
```

Login page:

```text
http://localhost:3000/login
```

## Menjalankan Full Stack Local

Dari root monorepo:

```bash
pnpm dev
```

Pastikan sebelumnya:

```bash
pnpm prisma:migrate
pnpm prisma:seed
```

Backend:

```text
http://localhost:4000
```

Frontend:

```text
http://localhost:3000
```

## Login

Seed awal membuat akun:

```text
email: admin@example.com
password: password123
role: PUSAT
```

Langkah login:

1. Buka `http://localhost:3000/login`.
2. Isi email dan password.
3. Klik `Login`.
4. Jika berhasil, aplikasi membuka dashboard.

## Menu

Menu utama:

- `Dashboard`: ringkasan barang, stok rendah, stok kosong, transaksi hari ini.
- `Barang`: list barang, search, filter, tambah, edit, dan nonaktifkan barang.
- `Kategori`: CRUD kategori barang.
- `Supplier`: CRUD supplier.
- `Stok Masuk`: input transaksi penambahan stok.
- `Stok Keluar`: input transaksi pengurangan stok.
- `Penyesuaian Stok`: koreksi stok final.
- `Riwayat Stok`: riwayat transaksi stok dengan filter.
- `Analisis Stok`: pemakaian rata-rata, estimasi habis, dan rekomendasi restock.
- `Laporan`: preview dan export Excel.
- `User`: manajemen user/cabang untuk role `PUSAT`.

## Tambah Barang

Role yang bisa mengelola barang: `CABANG`.

1. Buka menu `Barang`.
2. Klik `Tambah Barang`.
3. Isi field utama:
   - `Kode`: kode unik barang dalam cabang.
   - `Nama`: nama barang.
   - `Kategori`: optional.
   - `Supplier`: optional.
   - `Unit`: contoh `pcs`, `box`, `pack`, `kg`, `liter`.
   - `Stok Saat Ini`: stok awal saat barang dibuat.
   - `Minimum Stock`: batas stok rendah.
   - `Target Hari Stok`: target jumlah hari stok aman.
   - `Lead Time Restock`: estimasi lama barang datang setelah order.
   - `Harga Beli/Modal`: optional.
   - `Harga Jual`: optional.
4. Klik `Simpan`.

Catatan:

- Setelah barang dibuat, perubahan stok sebaiknya dilakukan melalui menu stok.
- Edit barang tidak dipakai untuk manipulasi `currentStock`.

## Input Stok Masuk

Role yang bisa input stok masuk: `CABANG`.

1. Buka menu `Stok Masuk`.
2. Pilih barang.
3. Cek stok saat ini yang muncul di form.
4. Isi `Quantity` lebih dari `0`.
5. Pilih tanggal transaksi.
6. Isi sumber/supplier dan keterangan jika diperlukan.
7. Klik submit.
8. Jika berhasil, stok barang bertambah dan transaksi tercatat di `Riwayat Stok`.

## Input Stok Keluar

Role yang bisa input stok keluar: `CABANG`.

1. Buka menu `Stok Keluar`.
2. Pilih barang.
3. Cek stok saat ini.
4. Isi `Quantity` lebih dari `0`.
5. Pastikan quantity tidak melebihi stok saat ini.
6. Pilih tanggal transaksi.
7. Isi tujuan dan keterangan jika diperlukan.
8. Klik submit.
9. Jika berhasil, stok barang berkurang dan transaksi tercatat di `Riwayat Stok`.

Jika quantity melebihi stok, API menolak transaksi dan stok tidak berubah.

## Melihat Laporan

1. Buka menu `Laporan`.
2. Pilih jenis laporan:
   - `Current Stock`
   - `Stock Transactions`
3. Untuk laporan transaksi, isi filter tanggal jika diperlukan.
4. Cek preview tabel.
5. Klik `Export Excel` untuk mengunduh file `.xlsx`.

## Melihat Analisis Stok

1. Buka menu `Analisis Stok`.
2. Pilih periode `7`, `30`, atau `90` hari.
3. Gunakan search untuk mencari barang tertentu.
4. Baca kolom:
   - `Stok`
   - `Minimum`
   - `Avg/Hari`
   - `Estimasi Habis`
   - `Rekomendasi Restock`
   - `Status`

Status analytics:

- `EMPTY`: stok kosong.
- `CRITICAL`: estimasi habis sangat dekat.
- `LOW`: stok berada di bawah atau sama dengan minimum.
- `SLOW_MOVING`: pemakaian rendah atau tidak ada transaksi keluar.
- `SAFE`: stok aman.

## Build

```bash
pnpm --filter @inventory/web build
```

Output build Next.js ada di:

```text
apps/web/.next
```

## Lint

```bash
pnpm --filter @inventory/web lint
```
