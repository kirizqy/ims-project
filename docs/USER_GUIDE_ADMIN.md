# User Guide Admin Cabang

Panduan ini untuk user role `CABANG`, yaitu admin operasional cabang yang mengelola data barang dan transaksi stok cabangnya sendiri.

## Akses dan Login

1. Buka aplikasi web:

```text
http://localhost:3000/login
```

2. Masukkan email dan password akun cabang.
3. Klik `Login`.
4. Setelah berhasil, aplikasi membuka dashboard.

Akun cabang dibuat oleh user `PUSAT` melalui menu `User`.

## Hak Akses Admin Cabang

Admin cabang bisa:

- Melihat dashboard cabangnya.
- Mengelola kategori.
- Mengelola supplier.
- Mengelola barang.
- Input stok masuk.
- Input stok keluar.
- Input penyesuaian stok.
- Melihat riwayat stok.
- Melihat analisis stok.
- Melihat dan export laporan cabang.

Admin cabang tidak bisa melihat atau mengubah data cabang lain.

## Dashboard

Menu: `Dashboard`

Dashboard menampilkan:

- Total barang aktif.
- Jumlah stok rendah.
- Jumlah barang kosong.
- Jumlah transaksi hari ini.
- Daftar stok yang perlu perhatian.
- Transaksi terbaru.

Gunakan dashboard sebagai halaman awal untuk memantau kondisi stok cabang.

## Kategori

Menu: `Kategori`

Kategori dipakai untuk mengelompokkan barang.

### Tambah Kategori

1. Buka menu `Kategori`.
2. Klik `Tambah Kategori`.
3. Isi nama kategori.
4. Klik `Simpan`.

### Edit Kategori

1. Buka menu `Kategori`.
2. Klik `Edit` pada kategori.
3. Ubah nama.
4. Klik `Simpan`.

### Hapus Kategori

1. Buka menu `Kategori`.
2. Klik `Hapus`.
3. Konfirmasi penghapusan.

Catatan: jika kategori masih dipakai barang, pastikan perubahan tidak mengganggu pengelompokan barang.

## Supplier

Menu: `Supplier`

Supplier dipakai sebagai referensi pemasok barang dan stok masuk.

### Tambah Supplier

1. Buka menu `Supplier`.
2. Klik `Tambah Supplier`.
3. Isi:
   - Nama supplier.
   - Telepon, optional.
   - Alamat, optional.
4. Klik `Simpan`.

### Edit Supplier

1. Buka menu `Supplier`.
2. Klik `Edit`.
3. Ubah data supplier.
4. Klik `Simpan`.

### Hapus Supplier

1. Buka menu `Supplier`.
2. Klik `Hapus`.
3. Konfirmasi penghapusan.

## Barang

Menu: `Barang`

Halaman barang digunakan untuk melihat, mencari, memfilter, menambah, mengedit, dan menonaktifkan barang.

### Tambah Barang

1. Buka menu `Barang`.
2. Klik `Tambah Barang`.
3. Isi data barang:

```text
Kode: kode unik barang di cabang
Nama: nama barang
Kategori: optional
Supplier: optional
Unit: pcs, box, pack, dus, kg, liter, dan lainnya
Stok Saat Ini: stok awal
Minimum Stock: batas stok rendah
Target Hari Stok: target jumlah hari stok aman
Lead Time Restock: estimasi lama barang datang setelah order
Harga Beli/Modal: optional
Harga Jual: optional
Status: Aktif atau Nonaktif
```

4. Klik `Simpan`.

Catatan:

- `Kode` harus unik dalam cabang.
- Setelah barang dibuat, perubahan stok normal dilakukan melalui menu stok.
- `Harga Beli/Modal` berguna untuk nilai persediaan atau modal gudang.
- `Harga Jual` boleh dikosongkan jika sistem hanya dipakai untuk gudang internal.

### Edit Barang

1. Buka menu `Barang`.
2. Cari barang memakai search atau filter.
3. Klik `Edit`.
4. Ubah data master barang.
5. Klik `Simpan`.

Catatan: stok saat ini tidak dimanipulasi dari edit barang. Gunakan `Stok Masuk`, `Stok Keluar`, atau `Penyesuaian Stok`.

### Nonaktifkan Barang

1. Buka menu `Barang`.
2. Klik `Nonaktifkan`.
3. Konfirmasi.

Barang tidak dihapus permanen. Status berubah menjadi `INACTIVE`.

## Stok Masuk

Menu: `Stok Masuk`

Gunakan stok masuk saat barang bertambah, misalnya karena pembelian, penerimaan dari gudang pusat, atau retur masuk.

Langkah:

1. Buka menu `Stok Masuk`.
2. Pilih barang.
3. Pastikan stok saat ini sudah sesuai.
4. Isi `Quantity` lebih dari `0`.
5. Isi tanggal transaksi.
6. Isi sumber/supplier jika diperlukan.
7. Isi keterangan jika diperlukan.
8. Submit form.

Hasil:

- `currentStock` barang bertambah.
- Transaksi tercatat dengan type `IN`.
- Transaksi muncul di menu `Riwayat Stok`.

## Stok Keluar

Menu: `Stok Keluar`

Gunakan stok keluar saat barang berkurang, misalnya karena pemakaian, distribusi, penjualan, atau transfer keluar.

Langkah:

1. Buka menu `Stok Keluar`.
2. Pilih barang.
3. Lihat stok saat ini.
4. Isi `Quantity` lebih dari `0`.
5. Pastikan quantity tidak lebih besar dari stok saat ini.
6. Isi tanggal transaksi.
7. Isi tujuan jika diperlukan.
8. Isi keterangan jika diperlukan.
9. Submit form.

Hasil:

- `currentStock` barang berkurang.
- Transaksi tercatat dengan type `OUT`.
- Jika quantity melebihi stok, transaksi ditolak dan stok tidak berubah.

## Penyesuaian Stok

Menu: `Penyesuaian Stok`

Gunakan penyesuaian stok untuk koreksi stok fisik, misalnya setelah stok opname.

Langkah:

1. Buka menu `Penyesuaian Stok`.
2. Pilih barang.
3. Isi stok final pada field `newStock`.
4. Isi tanggal dan keterangan.
5. Submit form.

Hasil:

- `currentStock` berubah menjadi nilai final.
- Transaksi tercatat dengan type `ADJUSTMENT`.

## Riwayat Stok

Menu: `Riwayat Stok`

Gunakan halaman ini untuk audit transaksi stok.

Fitur:

- Pagination.
- Filter tanggal.
- Filter type `IN`, `OUT`, atau `ADJUSTMENT`.
- Search transaction code atau nama barang.

Data yang tampil:

- Kode transaksi.
- Barang.
- Type transaksi.
- Quantity.
- Stok sebelum.
- Stok sesudah.
- Tanggal transaksi.
- Pembuat transaksi.

## Analisis Stok

Menu: `Analisis Stok`

Analisis stok membantu melihat pemakaian dan kebutuhan restock.

Langkah:

1. Buka menu `Analisis Stok`.
2. Pilih periode `7`, `30`, atau `90` hari.
3. Gunakan search jika perlu.
4. Baca tabel analisis.

Kolom penting:

- `Stok`: stok saat ini.
- `Minimum`: batas stok rendah.
- `Avg/Hari`: rata-rata stok keluar per hari.
- `Estimasi Habis`: perkiraan hari sampai stok habis.
- `Rekomendasi Restock`: jumlah yang disarankan untuk restock.
- `Status`: kondisi stok.

Status:

- `EMPTY`: stok kosong.
- `CRITICAL`: estimasi habis sangat dekat.
- `LOW`: stok rendah.
- `SLOW_MOVING`: barang jarang keluar.
- `SAFE`: stok aman.

## Laporan

Menu: `Laporan`

Jenis laporan:

- `Current Stock`: posisi stok saat ini.
- `Stock Transactions`: transaksi stok dalam periode tanggal.

### Melihat Preview

1. Buka menu `Laporan`.
2. Pilih jenis laporan.
3. Untuk transaksi, isi filter tanggal jika diperlukan.
4. Lihat preview tabel.

### Export Excel

1. Setelah preview sesuai, klik `Export Excel`.
2. File `.xlsx` akan diunduh.

## Rekomendasi Alur Harian

1. Cek dashboard.
2. Cek stok rendah dan stok kosong.
3. Input stok masuk jika ada penerimaan barang.
4. Input stok keluar untuk pemakaian/distribusi.
5. Cek riwayat stok untuk memastikan transaksi tercatat.
6. Cek analisis stok untuk rencana restock.
7. Export laporan jika dibutuhkan.
