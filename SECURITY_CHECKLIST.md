# Security Checklist

Basic security review untuk Inventory System.

Tanggal review: 2026-05-13

## Ringkasan Role

Kode aplikasi saat ini memakai role:

- `CABANG`: admin operasional cabang. Bisa create/update/delete data master cabang dan membuat transaksi stok.
- `PUSAT`: viewer/monitoring pusat untuk data inventory lintas cabang, sekaligus pemilik fitur manajemen akun cabang.

Istilah `admin/viewer` pada checklist dipetakan ke:

- Admin inventory: `CABANG`
- Viewer inventory: `PUSAT`

## Checklist

| Area | Status | Hasil Review |
| --- | --- | --- |
| Password hashing | OK | Password di-seed dan dibuat melalui `bcrypt.hash(...)`; login memakai `bcrypt.compare(...)`. Password tidak dikembalikan pada response login/user. |
| JWT secret dari env | FIXED | `JWT_SECRET` sekarang wajib dari environment. Aplikasi akan gagal start jika env ini kosong. |
| Endpoint protected pakai auth guard | OK | Endpoint bisnis memakai `JwtAuthGuard` dan `RolesGuard`. Endpoint public yang sengaja terbuka hanya `GET /` dan `POST /auth/login`. |
| Role guard admin/viewer | OK | Guard memeriksa metadata `@Roles(...)`. Endpoint write inventory hanya untuk `CABANG`; endpoint read bisa `PUSAT` dan `CABANG`; endpoint users hanya `PUSAT`. |
| Viewer tidak bisa create/update/delete | OK | `PUSAT` tidak bisa create/update/delete kategori, supplier, item, atau transaksi stok. E2E test memastikan `PUSAT` gagal `POST /stock/in`. |
| Validasi DTO | OK | `ValidationPipe` global memakai `whitelist`, `forbidNonWhitelisted`, dan `transform`. DTO memakai `class-validator`. |
| Quantity tidak negatif atau nol | OK | `POST /stock/in` dan `POST /stock/out` memakai `@Min(0.01)`. Adjustment memakai `newStock` final dengan `@Min(0)`. |
| `currentStock` tidak bisa dimanipulasi lewat update item | FIXED | `UpdateItemDto` tidak lagi menerima `currentStock`, service update item tidak menulis `currentStock`, dan frontend edit item tidak mengirim field tersebut. Stok hanya berubah lewat endpoint stok. |
| CORS config | OK | CORS dibaca dari `CORS_ORIGIN`. Jika kosong, hanya origin localhost development yang diizinkan. Jangan gunakan `*` untuk production. |
| `.env` tidak ter-commit | OK | `.env`, `.env.local`, dan `.env.test` masuk `.gitignore`. File yang tracked hanya `.env.example`. |
| Error response tidak bocor data sensitif | OK | Login memakai pesan generic `Invalid credentials`. Response user/login tidak menyertakan password. Error domain memakai pesan umum, bukan raw password/JWT. |

## Perubahan Dari Review Ini

- `JWT_SECRET` dibuat wajib di `AuthModule`.
- `PATCH /items/:id` tidak lagi menerima atau memproses `currentStock`.
- Form edit barang tidak mengirim `currentStock`.
- E2E test menambahkan validasi bahwa percobaan update `currentStock` lewat item API ditolak dan stok tetap sama.

## Catatan Lanjutan

Belum termasuk hardening lanjutan seperti rate limit login, security headers (`helmet`), audit log admin, atau refresh token flow. Itu bisa ditambahkan setelah fitur utama stabil.
