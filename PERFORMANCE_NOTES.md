# Performance Notes

Basic performance review untuk Inventory System.

Tanggal review: 2026-05-13

## Status Saat Ini

| Area | Status | Catatan |
| --- | --- | --- |
| Endpoint list pagination | OK | `GET /items`, `GET /stock/transactions`, `GET /users`, `GET /categories`, dan `GET /suppliers` memakai pagination `page` dan `limit`. |
| Search/filter tidak mengambil semua data | OK | Search/filter item, transaksi stok, kategori, dan supplier diproses di query Prisma, bukan filter seluruh data di frontend. |
| Dashboard summary | OK | Summary memakai query agregat/count dan `take: 10` untuk transaksi terbaru serta low stock list. Ringkasan per cabang untuk `PUSAT` sudah memakai `groupBy`, bukan query per cabang. |
| Analytics stock | OK untuk data menengah | Analytics mengambil item aktif sesuai filter, lalu aggregate transaksi OUT dengan `groupBy itemId`. Aman untuk data menengah, selama filter cabang/search/periode dipakai dengan wajar. |
| Index database | OK | Index dasar ditambahkan untuk filter/search inventory dan transaksi stok. |

## Index Database

Index yang relevan di Prisma schema:

- `items.code`: index baru untuk pencarian/filter kode barang.
- `items.name`: index baru untuk pencarian nama barang.
- `items.status`: index baru untuk filter status barang.
- `items.branchId`: sudah ada untuk scope data per cabang.
- `items.branchId + items.code`: unique index untuk menjaga kode unik per cabang.
- `stock_transactions.itemId`: sudah ada untuk lookup transaksi per barang.
- `stock_transactions.type`: index baru untuk filter tipe transaksi.
- `stock_transactions.transactionDate`: sudah ada untuk filter dan sort tanggal transaksi.
- `stock_transactions.transactionCode`: sudah ter-index oleh unique constraint `@unique`.

Migration index baru:

```text
apps/api/prisma/migrations/20260513043000_add_inventory_performance_indexes
```

## Perubahan Dari Review Ini

- Menambahkan index Prisma untuk `Item.code`, `Item.name`, `Item.status`, dan `StockTransaction.type`.
- Memastikan index `StockTransaction.itemId`, `StockTransaction.transactionDate`, dan `StockTransaction.transactionCode` sudah tersedia.
- Mengubah `GET /categories` dan `GET /suppliers` menjadi paginated response dengan `search`, `branchId`, `page`, dan `limit`.
- Mengubah halaman kategori dan supplier agar search/pagination memakai backend.
- Mengubah dropdown kategori/supplier di form barang agar mengambil data via `limit=100`.
- Mengoptimalkan dashboard pusat supaya ringkasan per cabang memakai agregasi `groupBy`.

## Catatan Batasan

- Search saat ini memakai `contains`/case-insensitive. Untuk PostgreSQL, B-tree index standar tidak optimal untuk pencarian substring seperti `%keyword%`.
- Untuk data besar, pertimbangkan `pg_trgm` dan GIN index pada `items.code`, `items.name`, `categories.name`, dan `suppliers.name`.
- Pagination masih memakai offset (`skip/take`). Ini cukup untuk data kecil-menengah, tapi untuk tabel transaksi yang sangat besar bisa diganti cursor pagination.
- Analytics masih menghitung semua item aktif dalam hasil filter. Jika data item sangat besar, tambahkan pagination atau background materialized summary.

## Optimasi Lanjutan Nanti

- Tambahkan composite index berdasarkan pola query nyata:
  - `items(branchId, status)`
  - `items(branchId, categoryId)`
  - `items(branchId, supplierId)`
  - `stock_transactions(branchId, transactionDate)`
  - `stock_transactions(branchId, type, transactionDate)`
- Tambahkan trigram search untuk pencarian substring yang sering dipakai.
- Tambahkan cache singkat untuk dashboard summary jika trafik meningkat.
- Tambahkan materialized view atau tabel snapshot harian untuk analytics stok lintas cabang.
- Tambahkan benchmark query dengan `EXPLAIN ANALYZE` setelah volume data realistis tersedia.
