# User Guide Viewer Pusat

Panduan ini untuk user role `PUSAT`, yaitu viewer/monitoring pusat yang mengontrol dan memantau kondisi inventory lintas cabang.

## Akses dan Login

1. Buka aplikasi web:

```text
http://localhost:3000/login
```

2. Masukkan email dan password.
3. Klik `Login`.
4. Setelah berhasil, aplikasi membuka dashboard.

Akun seed awal:

```text
email: admin@example.com
password: password123
role: PUSAT
```

## Hak Akses Viewer Pusat

Viewer pusat bisa:

- Melihat dashboard lintas cabang.
- Melihat barang lintas cabang.
- Melihat kategori dan supplier.
- Melihat riwayat transaksi stok.
- Melihat analisis stok lintas cabang.
- Melihat dan export laporan.
- Membuat dan mengelola akun cabang melalui menu `User`.

Viewer pusat tidak bisa:

- Input stok masuk.
- Input stok keluar.
- Input penyesuaian stok.
- Create/update/delete barang, kategori, atau supplier operasional cabang.

## Dashboard Pusat

Menu: `Dashboard`

Dashboard pusat menampilkan:

- Total barang aktif.
- Jumlah stok rendah.
- Jumlah barang kosong.
- Transaksi hari ini.
- Transaksi terbaru.
- Stok yang perlu perhatian.
- Ringkasan stok per cabang.

Gunakan dashboard untuk melihat cabang mana yang stoknya rendah, kosong, atau perlu perhatian.

## User dan Cabang

Menu: `User`

Menu ini dipakai pusat untuk membuat akun cabang.

### Buat Akun Cabang

1. Buka menu `User`.
2. Klik tambah user.
3. Isi informasi user:
   - Nama user cabang.
   - Email.
   - Password.
   - Role `CABANG`.
   - Status `ACTIVE`.
4. Isi informasi cabang:
   - Kode cabang.
   - Nama cabang.
   - Telepon cabang, optional.
   - Alamat cabang, optional.
5. Simpan.

Setelah akun dibuat, user cabang bisa login dan mengelola data inventory cabangnya sendiri.

### Nonaktifkan Akun Cabang

1. Buka menu `User`.
2. Pilih user.
3. Nonaktifkan akun.

User dengan status `INACTIVE` tidak bisa login.

## Melihat Barang

Menu: `Barang`

Pusat bisa melihat list barang lintas cabang.

Fitur:

- Pagination.
- Search kode atau nama barang.
- Filter kategori.
- Filter status.
- Badge status stok.

Pusat menggunakan halaman ini untuk membandingkan kondisi barang antar cabang, bukan untuk mengubah stok.

## Melihat Kategori dan Supplier

Menu: `Kategori` dan `Supplier`

Pusat bisa melihat data kategori dan supplier sebagai referensi. Pengelolaan kategori dan supplier operasional dilakukan oleh cabang.

Gunakan search dan pagination untuk mencari data tertentu.

## Melihat Riwayat Stok

Menu: `Riwayat Stok`

Pusat bisa memantau transaksi stok lintas cabang.

Filter yang tersedia:

- Tanggal mulai.
- Tanggal akhir.
- Type transaksi:
  - `IN`
  - `OUT`
  - `ADJUSTMENT`
- Search transaction code atau nama barang.

Gunakan riwayat stok untuk audit:

- Barang apa yang sering keluar.
- Cabang mana yang aktif melakukan transaksi.
- Apakah ada penyesuaian stok yang perlu dicek.

## Melihat Analisis Stok

Menu: `Analisis Stok`

Analisis stok membantu pusat melihat kebutuhan restock dan risiko kehabisan barang.

Langkah:

1. Buka menu `Analisis Stok`.
2. Pilih periode:
   - `7 hari`
   - `30 hari`
   - `90 hari`
3. Gunakan search untuk barang tertentu.
4. Jika tersedia, gunakan filter cabang.
5. Baca tabel dan insight card.

Kolom penting:

- `Barang`: kode dan nama barang.
- `Stok`: stok saat ini.
- `Minimum`: batas stok rendah.
- `Avg/Hari`: rata-rata stok keluar per hari pada periode terpilih.
- `Estimasi Habis`: estimasi hari hingga stok habis.
- `Rekomendasi Restock`: jumlah restock yang disarankan.
- `Status`: kondisi stok.

Status analytics:

- `EMPTY`: stok kosong.
- `CRITICAL`: estimasi habis sangat dekat.
- `LOW`: stok rendah.
- `SLOW_MOVING`: barang jarang keluar atau tidak bergerak.
- `SAFE`: stok aman.

Cara membaca rekomendasi:

- Jika `Avg/Hari` bernilai `0`, sistem tidak bisa menghitung estimasi habis.
- Jika stok di bawah minimum, rekomendasi restock minimal mengembalikan stok ke batas minimum.
- Jika item memiliki `Target Hari Stok` dan `Lead Time Restock`, rekomendasi mempertimbangkan kebutuhan selama periode tersebut.

## Melihat Laporan

Menu: `Laporan`

Jenis laporan:

- `Current Stock`: posisi stok saat ini.
- `Stock Transactions`: transaksi stok dalam periode tertentu.

### Current Stock

1. Buka menu `Laporan`.
2. Pilih `Current Stock`.
3. Jika tersedia, pilih cabang atau biarkan semua cabang.
4. Cek preview tabel.
5. Klik `Export Excel` jika butuh file.

### Stock Transactions

1. Buka menu `Laporan`.
2. Pilih `Stock Transactions`.
3. Isi filter tanggal.
4. Jika tersedia, pilih cabang atau biarkan semua cabang.
5. Cek preview tabel.
6. Klik `Export Excel`.

## Workflow Monitoring Pusat

Alur monitoring yang disarankan:

1. Buka dashboard untuk melihat cabang dengan stok rendah atau kosong.
2. Buka `Analisis Stok` untuk melihat item critical dan rekomendasi restock.
3. Buka `Riwayat Stok` untuk audit transaksi barang yang bermasalah.
4. Buka `Laporan` dan export Excel untuk rekap.
5. Jika cabang baru akan memakai sistem, buat akun di menu `User`.

## Catatan Operasional

- Pusat sebaiknya tidak mengubah data operasional stok cabang langsung.
- Koreksi stok dilakukan oleh cabang melalui `Penyesuaian Stok`.
- Pusat memakai data untuk monitoring, evaluasi restock, dan kontrol cabang.
- Jika data cabang tidak muncul, pastikan user cabang sudah aktif dan data barang sudah dibuat oleh cabang tersebut.
