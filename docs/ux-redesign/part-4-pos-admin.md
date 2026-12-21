# Part 4 — POS admin (Kasir (POS), produk & stok, kategori, akun kasir)

Status: analisis Tahap 1, menunggu persetujuan · 18 Des 2026

Sumber: [Laporan audit](../mobile-ux-audit.md) (T-9, T-13, T-15, T-21, T-22; inventaris `/pos*`), PRD v2.2 (POS-01–17, CSH-01–04), [`pos/index.tsx`](../../src/app/%28main%29/pos/index.tsx), [`products/index.tsx`](../../src/app/%28main%29/pos/products/index.tsx), [`products/[id].tsx`](../../src/app/%28main%29/pos/products/%5Bid%5D.tsx), [`products/form.tsx`](../../src/app/%28main%29/pos/products/form.tsx), [`categories.tsx`](../../src/app/%28main%29/pos/categories.tsx), [`cashiers/index.tsx`](../../src/app/%28main%29/pos/cashiers/index.tsx), [`cashiers/[id].tsx`](../../src/app/%28main%29/pos/cashiers/%5Bid%5D.tsx), [`password-reveal.tsx`](../../src/components/pos/password-reveal.tsx), screenshot `pos-home`, `products`, `product-detail`, `product-form`, `product-form-discard`, `categories`, `category-dup`, `cashiers`, `cashier-created`.

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2. Template visual: [template-ui.md](template-ui.md).

Cakupan: pengaturan POS oleh Pemilik. Transaksi POS dan Laporan Penjualan masuk Part 6 (pemantauan penjualan). Mode Kasir masuk Part 5.

## 1. Tujuan pengguna (Pemilik)

- Menyiapkan POS dengan cepat: kategori → produk → akun kasir (opsional).
- Merawat katalog harian: mengubah harga, menambah stok masuk, mengoreksi stok, menonaktifkan produk, dan memantau stok menipis.
- Mengelola kasir: membuat akun dan menyerahkan password awal, menempatkan atau memindahkan kasir ke outlet, mereset password, dan menonaktifkan kasir.

## 2. Inventaris dan alur saat ini

| Layar | Isi sekarang | Catatan |
|---|---|---|
| `/pos` Kasir (POS) | Notice "sudah aktif", kartu oranye "Mulai dalam 3 langkah", menu dengan ikon berkotak (Mode Kasir, Produk & Stok + badge menipis, Kategori, Akun Kasir, Transaksi POS, Laporan), tombol Nonaktifkan Kasir (POS) | Perangkat: panduan tetap tampil walaupun langkahnya sudah selesai; kartu dan ikon berkotak bertentangan dengan template |
| `/pos/products` | Cari, 2 baris chip (kategori, status), banner kuning stok menipis, baris produk dengan avatar huruf dan badge stok | Perangkat: ±400 dp sebelum produk pertama terlihat |
| `/pos/products/[id]` | Chip status dan stok, nama + harga, kartu info, foto 0/3, kartu stok dengan Stok masuk/Koreksi, riwayat stok, tombol Aktifkan/Nonaktifkan | Perangkat: stok dan aksinya berada di tengah halaman, di bawah foto |
| `/pos/products/form` | 9 kolom dalam satu halaman, checkbox Tanpa stok, Simpan Produk | **T-13** Perangkat: back membuang isian tanpa konfirmasi. Kode 18 Des: belum ada penjaga keluar |
| `/pos/categories` | Daftar, tambah/ubah lewat sheet, hapus ditolak jika ada produk | **T-15** Perangkat: galat nama ganda mirip teks bantu. Kode: kini memakai `error` di field; perlu diuji ulang |
| `/pos/cashiers` | Daftar dengan filter outlet, sheet Akun kasir baru (nama + outlet), sheet password awal | **T-9** Kode 18 Des: `BottomSheet` masih tertutup saat area gelap diketuk, sehingga password hilang |
| `/pos/cashiers/[id]` | Ubah nama, pindah outlet, reset password, nonaktif/aktif, riwayat login | Perangkat: hanya detail yang diuji; reset, nonaktif, dan pindah outlet belum |

## 3. Prioritas UX (maksimal 3)

**P1 · Isian dan password bisa hilang tanpa peringatan (T-13, T-9)**
- Bukti: **Perangkat** `product-form-discard`: form produk yang sudah terisi langsung dibuang saat back. **Kode** `password-reveal.tsx` → `BottomSheet` dengan `Pressable` overlay `onPress={onClose}`, jadi ketukan di luar sheet menutup password awal yang "tidak bisa dilihat lagi".
- Dampak: pemilik mengetik ulang produk, atau harus mereset password kasir yang baru dibuat.
- Perlu diverifikasi: perilaku back Android pada sheet password, dan form ubah produk (bukan tambah).

**P2 · Katalog sulit dipindai dan aksi stok tersembunyi**
- Bukti: **Perangkat** `products`: dua baris chip ditambah banner menghabiskan sekitar setengah layar pertama. Badge "Stok 4" (kuning) dan "Habis" (merah) adalah kotak berwarna. Produk nonaktif punya dua badge bertumpuk. `product-detail`: Stok masuk/Koreksi berada di kartu abu-abu di bawah foto. **Kode** T-22: stepper dan target sentuh kecil.
- Dampak: tugas harian (cek stok, tambah stok) perlu banyak gulir; status sulit dibedakan pada huruf besar.
- Perlu diverifikasi: daftar dengan lebih dari 30 produk dan foto, pada huruf 1,5×.

**P3 · Beranda POS tidak membedakan "menyiapkan" dari "sehari-hari"**
- Bukti: **Perangkat** `pos-home`: panduan 3 langkah dalam kartu oranye tetap tampil di atas menu walaupun kategori dan produk sudah ada. Menu memakai ikon berkotak. Nonaktifkan Kasir (POS) memakai tombol merah besar di bawah. **Kode** `pos/index.tsx`: status langkah tidak dicentang dari data.
- Dampak: pemilik yang sudah berjualan harus melewati panduan; status (stok menipis, jumlah kasir aktif) tidak terlihat sebelum membuka menu.
- Perlu diverifikasi: apakah `pos.status` menyediakan jumlah kategori, produk, dan kasir untuk menandai langkah.

## 4. Usulan desain

- **Beranda POS:**
  - Panduan berupa daftar langkah datar dengan tanda centang dari data (✓ Kategori · 3, ✓ Produk · 9, ○ Akun kasir). Panduan menghilang sendiri setelah langkah wajib selesai, lalu bisa dibuka lagi lewat tautan.
  - Menu berupa baris datar tanpa ikon berkotak, dengan ringkasan di kanan: "Produk & Stok · 2 menipis", "Akun Kasir · 2 aktif".
  - Mode Kasir menjadi aksi utama di paling atas.
  - Nonaktifkan Kasir (POS) berupa tautan merah di bawah, dengan dialog yang menjelaskan dampaknya.
- **Produk & Stok:**
  - Cari, lalu satu baris filter (kategori ▾, status ▾).
  - Stok menipis berupa baris datar bertitik kuning yang langsung memfilter.
  - Baris produk berisi foto atau inisial, nama, kategori · harga, dan stok sebagai teks di kanan (merah hanya untuk "Habis", kuning untuk menipis). Produk nonaktif ditulis "Nonaktif" dengan warna redup.
- **Detail produk:**
  - Nama, harga, dan stok besar di atas, dengan aksi **Stok masuk** dan **Koreksi** di bawahnya.
  - Isian jumlah memakai template keypad dari Part 2.
  - Lalu foto, info produk (baris datar), riwayat stok berupa kalimat ("+20 stok masuk · Rina · 17 Des 09.10"), dan Nonaktifkan sebagai tautan.
- **Form produk:**
  - Dikelompokkan: Info (nama, kategori, harga jual), Stok (stok awal, batas menipis, tanpa stok), lalu Lainnya (modal, satuan, SKU, deskripsi; terlipat).
  - Saat keluar dengan perubahan, muncul dialog "Buang perubahan?" (T-13).
- **Kategori:** daftar datar dengan jumlah produk per kategori. Hapus dinonaktifkan dan diberi alasan inline jika masih ada produk. Galat nama ganda ditampilkan sebagai galat merah di field (T-15).
- **Akun kasir:**
  - Baris berisi nama, username · outlet, login terakhir, dan status sebagai teks.
  - Buat akun memakai layar penuh atau sheet yang tidak bisa ditutup dengan mengetuk luar. Password awal hanya bisa ditutup lewat "Sudah dicatat" (T-9), dengan Salin dan Bagikan.
  - Detail: pindah outlet dengan ringkasan dampak (sesi dicabut, login dengan kode outlet baru), reset password memakai layar password yang sama, nonaktifkan berupa tautan merah.
- 🆕 **Usulan perlu persetujuan PM:** panduan yang menghilang sendiri berdasarkan data; ringkasan angka di menu POS; tombol Bagikan password awal.
- **Bergantung pada backend:** jumlah kategori, produk, dan kasir untuk panduan dan ringkasan, jika `pos.status` belum menyediakannya.

**Status yang dicakup:** POS belum aktif (aktivasi), katalog kosong, pencarian tanpa hasil, produk habis/nonaktif, foto gagal diunggah, form dengan galat field, kategori tidak bisa dihapus, kasir belum pernah login, kasir nonaktif, akun ditangguhkan (perubahan disembunyikan), huruf 1,5×.

## 5. Cakupan Artifact (Tahap 2)

Satu prototipe 390×844 dengan 3 arah pembanding, mengikuti template:
- Beranda POS → Produk & Stok → Detail produk → Stok masuk (keypad) → kembali dengan riwayat baru.
- Tambah produk → keluar saat terisi → dialog Buang perubahan.
- Kategori: tambah, nama ganda (galat), hapus yang diblokir.
- Akun kasir: buat → password awal (tidak bisa ditutup dengan mengetuk luar) → detail → pindah outlet.
- Tweaks: ukuran huruf, panduan belum/sudah selesai, akun ditangguhkan.

Data fiktif: Kopi Senja, produk Americano, Cappuccino (stok 4), Matcha Latte (habis), Es Kopi Pandan (nonaktif), dan lainnya. Kasir: Dimas Pratama (Tebet), Sari Wulan (Tebet), Yoga Saputra (Bintaro).

## Tiga arah pembanding

Kanvas: https://claude.ai/artifact/45L3wZEjHSEBtmWSpweGmT (artboard Alur = A, ArahB, ArahC). Semua arah memakai alur turunan yang sama: detail produk, stok masuk/koreksi dengan template keypad, form produk dengan dialog "Buang perubahan?", sheet kategori (hapus diblokir bila masih dipakai, galat nama ganda), kasir baru → layar password awal (hanya bisa ditutup lewat "Sudah dicatat"; ada Salin dan Bagikan), pindah outlet dengan ringkasan dampak.

| Arah | Beranda POS | Kekuatan | Risiko |
| --- | --- | --- | --- |
| A · Menu ringkas | Tombol Mode Kasir, lalu baris menu datar dengan angka ringkas (mis. "2 menipis/habis", "3 aktif") | Paling dekat dengan struktur sekarang; mudah dipindai | Stok menipis tetap butuh satu ketukan |
| B · Perlu perhatian | Bagian "Perlu perhatian" berisi produk menipis/habis (aksi "+ Stok" langsung) dan kasir yang belum pernah login, lalu menu tanpa angka | Masalah terlihat dan bisa langsung diselesaikan | Butuh data menipis + login kasir di satu respons (cek backend) |
| C · Satu layar bertab | Tab Produk / Kategori / Kasir langsung di Beranda POS; Transaksi POS dan Laporan jadi tautan | Lebih sedikit lompatan layar | Tab bersaing dengan tombol Mode Kasir; layar padat di skala 1,5× |

Panduan "Mulai jualan" (checklist dari data) muncul di ketiga arah hanya saat kategori atau produk masih kosong (Tweak "POS baru").
Pemeriksaan baru lewat membaca kode, belum dirender.

## Keputusan — Arah A dipilih

- Pemilik memilih **A · Menu ringkas**.
- Tombol "Buka Mode Kasir" berbentuk pill tosca besar di atas dinilai jelek. Sekarang diganti **tombol gelap melayang di bawah tengah** (ikon mesin kasir tosca, teks putih), pola yang sama dengan FAB QRIS di Beranda. Bagian atas Beranda POS langsung dibuka dengan menu KELOLA.
- Ruang kosong di bawah daftar Beranda POS ditambah (112px) supaya tombol tidak menutupi baris terakhir.
- **Revisi:** tombol melayang dibatalkan karena halaman terasa banyak ruang kosong. Bagian atas Beranda POS sekarang berisi ringkasan **Penjualan POS hari ini** (total, jumlah transaksi, jam transaksi terakhir) lalu **baris datar "Buka Mode Kasir"** (ikon mesin kasir tosca, subjudul, chevron), sama seperti baris Terima Pembayaran. Ruang bawah daftar kembali 28px.
- Ketergantungan: ringkasan hari ini butuh total penjualan POS per hari untuk semua outlet. Cek apakah endpoint laporan bisa dipakai, atau perlu endpoint ringkas (backend).

## Keputusan akhir — Arah B

- Pemilik pindah ke **B** (artboard ArahB). Ringkasan hari ini dan baris "Buka Mode Kasir" tetap di atas.
- **Perlu perhatian dibuat bagian sendiri:** dipisah dari menu Kelola dengan pita abu tipis 8px selebar layar (bukan kotak membulat). Judulnya tebal dengan jumlah ("Perlu perhatian · 3"), maksimal 3 baris, lalu "Lihat semua" (buka Produk & Stok dengan filter menipis/habis) bila lebih dari 3. Isinya: produk habis (titik merah) atau menipis (titik kuning) dengan aksi "+ Stok", dan kasir yang belum pernah login (titik abu).
- Ketergantungan backend: daftar menipis/habis dan status login kasir sebaiknya tersedia tanpa memuat seluruh katalog.
