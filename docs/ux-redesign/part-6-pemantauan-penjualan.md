# Part 6 — Pemantauan penjualan (Transaksi POS + Laporan)

Status: Arah B dipilih; ringkasan disederhanakan · 18 Des 2026

Sumber: [Laporan audit](../mobile-ux-audit.md) (T-24; inventaris `/pos/orders`, `/pos/reports`, `/kasir/order/[id]`), PRD v2.2 (POS-07, POS-08, POS-11, POS-12, OUT-09), [`pos/orders.tsx`](../../src/app/%28main%29/pos/orders.tsx), [`pos/reports.tsx`](../../src/app/%28main%29/pos/reports.tsx), [`order-row.tsx`](../../src/components/pos/order-row.tsx), [`kasir/order/[id].tsx`](../../src/app/kasir/order/%5Bid%5D.tsx), [`date-range.ts`](../../src/lib/date-range.ts).

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2. Template visual: [template-ui.md](template-ui.md). Analisis ini hanya dari membaca kode dan dokumen; belum ada uji perangkat baru.

Cakupan: dua layar Pemilik yang dibuka dari Beranda POS (Part 4): **Transaksi POS** dan **Laporan Penjualan**, ditambah titik masuk ke detail order (refund). Riwayat di Mode Kasir sudah selesai di Part 5; mutasi QRIS di Part 2.

## 1. Tujuan pengguna

- **Pemilik, harian:** "Hari ini laku berapa, di outlet mana, oleh kasir siapa?" lalu mencocokkan uang tunai di laci dengan angka per kasir (POS-12).
- **Pemilik, mencari satu order:** menemukan order tertentu (pelanggan komplain, mau refund) secepat mungkin dengan sedikit filter.
- **Pemilik, mingguan:** melihat tren 7/30 hari, produk terlaris, dan perbandingan outlet (POS-08, OUT-09).

## 2. Inventaris dan alur saat ini

| Layar | Isi sekarang | Catatan |
|---|---|---|
| `/pos/orders` Transaksi POS | Pemilih outlet, lalu 4 baris chip: rentang (Hari ini/Kemarin/7 hari/30 hari, default **7 hari**), status (6 pilihan), metode (3), kasir (bila ada). Lalu "rentang · WIB" + "N order", daftar order berhalaman | **T-24** Kode: hingga 5 kelompok kontrol sebelum order pertama; tanpa tombol reset. Default 7 hari, padahal Laporan default Hari ini |
| Baris order (`OrderRow`) | Ikon tunai/QR, judul **nomor order** (TRX-…), keterangan outlet · tanggal-jam · metode · kasir, kanan nominal + status berwarna | Kode: yang paling dicari (nominal, jam) bukan judul; keterangan 4 bagian terpotong di layar kecil. Refund memakai `colors.info` |
| `/pos/reports` Laporan Penjualan | Pemilih outlet, chip rentang (default Hari ini), 4 kotak `Stat` sama besar (Penjualan bersih, Transaksi, Tunai, QRIS POS), kartu rincian (kotor, diskon, refund, bersih, laba kotor, QRIS di luar kasir), catatan, 5 produk terlaris, kartu per outlet, lalu satu kartu per kasir (4 baris tiap kasir) | Perangkat: bisa dibuka; ketepatan angka belum diuji. Kode: "Penjualan bersih" muncul 2×; "QRIS di luar kasir" berada di kartu yang sama dengan angka yang tidak menjumlahkannya |
| `/kasir/order/[id]` | Detail, struk, refund (sheet alasan, batas hari) | Dibuka dari Transaksi POS. Tidak diubah di Part 6 selain titik masuk |

Alur antar-layar: Laporan dan Transaksi POS berdiri sendiri. Mengetuk baris kasir, outlet, atau produk di Laporan tidak membuka apa pun. Hanya `status=PENDING` yang bisa dikirim lewat parameter ke Transaksi POS.

## 3. Prioritas UX (maks. 3)

### P1 — Filter Transaksi POS memakan layar (T-24)

- **Bukti:** Kode (`orders.tsx`: `OutletFilter` + 4 `ChipRow` sebelum `FlatList`). Audit T-24 dan rekomendasi "Reset filter dengan satu ketukan".
- **Dampak:** di huruf 1,5× atau layar kecil, order pertama turun jauh; Pemilik tidak tahu filter mana yang aktif setelah menggulir chip ke samping.
- **Usulan:** satu baris kontrol saja: **outlet ▾ · rentang ▾ · Filter (N)**, semua gaya chip dropdown (lime bila aktif, sesuai Part 5). Status, metode, dan kasir pindah ke sheet "Filter" dengan tombol **Reset** dan **Terapkan**. Filter aktif tampil sebagai chip kecil yang bisa dihapus (×) di bawah baris kontrol. Default rentang disamakan: **Hari ini**.

### P2 — Laporan: angka setara semua, tanpa urutan baca

- **Bukti:** Kode (`reports.tsx`: 4 `Stat` sama besar + kartu rincian yang mengulang "Penjualan bersih"; per kasir = satu kartu berisi 4 `InfoRow` per orang). Tidak ada nomor T-*; audit menandai layar ini "Baik" tetapi hanya untuk bisa dibuka.
- **Dampak:** jawaban "laku berapa" tidak menonjol; mencocokkan kas 5 kasir butuh menggulir 5 kartu panjang; QRIS di luar kasir mudah disangka bagian penjualan.
- **Usulan:**
  - Kartu ringkasan pola Part 5: atas tosca **Penjualan bersih** + jumlah transaksi; bawah putih dua kolom **Tunai | QRIS (POS)**.
  - Rincian sebagai baris datar berbentuk perhitungan: Penjualan kotor − Diskon − Refund = **Penjualan bersih**; laba kotor di bawahnya bila ada.
  - **Per kasir** sebagai tabel ringkas satu baris per kasir: nama · transaksi · **tunai** (kolom utama untuk cocok kas) · bersih.
  - "QRIS di luar kasir" dipisah sebagai baris info sendiri di bawah, dengan tautan ke mutasi (Part 2).

### P3 — Laporan dan Transaksi tidak tersambung; baris order sulit dipindai

- **Bukti:** Kode (`reports.tsx` tanpa `onPress` di baris kasir/outlet/produk; `orders.tsx` hanya membaca `params.status`; `OrderRow` judul = `orderNumber`).
- **Dampak:** angka aneh di Laporan ("Kasir Sari tunai kurang") tidak bisa ditelusuri ke ordernya tanpa mengatur ulang 4 filter secara manual.
- **Usulan:**
  - Baris kasir, outlet, dan "Lihat semua transaksi" di Laporan membuka Transaksi POS **dengan filter yang sama** (outlet, rentang, kasir) sudah terpasang dan terlihat sebagai chip.
  - Baris order: judul **nominal**, keterangan **jam · metode · kasir**, nomor order kecil; status titik + teks (template). Order dikelompokkan per tanggal dengan subtotal hari (berguna di 7/30 hari). Sama dengan pola Riwayat Part 5 dan mutasi Part 2.
  - Ketergantungan: `orders.list` sudah menerima `cashierId`, `outletId`, `dateFrom/dateTo` (Kode `services/orders.ts`), jadi tautan bisa jalan tanpa perubahan backend. Filter order yang dibuat Pemilik di Mode Kasir belum ada di kontrak (TODO(BE) di `orders.tsx`).

## 4. Status dan kasus tepi yang harus tergambar

Memuat; gagal + Coba lagi; kosong ("Belum ada penjualan di periode ini"); filter tanpa hasil + Reset; Semua outlet vs satu outlet (per outlet hanya saat Semua); `grossProfit` null (baris laba kotor hilang + catatan harga modal); refund pada tanggal refund (catatan); kasir dinonaktifkan tetap tampil di per kasir; baris Pemilik di per kasir; huruf 1,5×.

## 5. Lingkup Artifact (Tahap 2)

Satu kanvas Part 6, 3 arah pembanding, mobile 390×844, Bahasa Indonesia, data rupiah fiktif (outlet Tebet/Bintaro, kasir Dimas/Sari/Pemilik).

- Layar: Transaksi POS (daftar, sheet Filter, filter aktif, kosong), Laporan (Hari ini dan 7 hari), tautan Laporan → Transaksi terfilter, detail order (cukup layar ringkas + tombol Refund untuk menunjukkan titik masuk).
- Tweaks: outlet (Semua/Tebet), rentang, data kosong, laba kotor tersedia ya/tidak, ukuran huruf 1,0×/1,5×.
- Arah yang akan dibandingkan (draf):
  - **A · Dua layar dirapikan:** Transaksi dan Laporan tetap terpisah seperti sekarang, dengan P1–P3 diterapkan.
  - **B · Satu layar "Penjualan" dengan segmen Ringkasan | Transaksi:** filter outlet + rentang dipakai bersama oleh kedua segmen.
  - **C · Laporan sebagai pintu masuk:** Laporan di atas, daftar transaksi terbaru langsung di bawahnya; Transaksi POS penuh hanya lewat "Lihat semua" / tautan per kasir.

## 6. Pertanyaan terbuka

- Default rentang Transaksi POS: Hari ini (usulan) atau tetap 7 hari?
- Apakah Pemilik perlu ekspor/bagikan laporan dari mobile? PRD tidak meminta; tidak dimasukkan.

## 7. Tiga arah pembanding (kanvas)

Kanvas: https://claude.ai/artifact/X6PT8JwZuGNknLCYNEkGxy (slug f3b2b6d7-cb45-482a-becd-a686b751a4b2). `Alur.dc.html` = satu komponen dengan prop `varian` A/B/C; `ArahB`/`ArahC` membungkusnya. Tweaks: ukuran huruf, kondisi Normal/Kosong/Memuat/Gagal, laba kotor tersedia.

Sama di ketiga arah:
- Baris kontrol tunggal: chip dropdown lime **outlet ▾ · rentang ▾**, plus **Filter · N** di Transaksi. Sheet Filter (Status, Metode, Kasir) dengan Reset dan tombol "Tampilkan N order" yang menghitung langsung. Filter aktif tampil sebagai chip × + Reset.
- Laporan: kartu ringkasan pola Part 5 (atas tosca Penjualan bersih + "✓ N transaksi lunas", bawah putih Tunai | QRIS POS); Rincian sebagai perhitungan kotor − diskon − refund = bersih; laba kotor atau ajakan isi harga modal; tabel Per kasir (Kasir · Trx · **Tunai** · Bersih); Per outlet hanya saat Semua outlet; 5 produk terlaris; QRIS di luar kasir sebagai baris terpisah dengan tautan Mutasi.
- Ketuk baris kasir/outlet → Transaksi POS dengan outlet + kasir terpasang (tanpa perubahan backend).
- Baris order: nominal sebagai judul, "jam · metode · kasir · outlet · #nomor", status titik + teks; dikelompokkan per hari dengan subtotal lunas; Muat lagi per 25.
- Detail order ringkas + Refund (dialog) yang langsung mengubah laporan.

| Arah | Struktur | Kelebihan | Risiko |
|---|---|---|---|
| A · Dua layar dirapikan | Beranda POS → Laporan / Transaksi POS terpisah; Laporan diakhiri "Lihat semua transaksi" | Paling dekat dengan aplikasi; perubahan navigasi kecil | Pemilik tetap harus memilih layar dulu |
| B · Satu layar Penjualan | Segmen Ringkasan \| Transaksi; outlet + rentang dipakai bersama | Tidak kehilangan konteks saat pindah ringkasan ↔ daftar | Menggabungkan 2 menu PRD (HOME-03) jadi satu; Beranda POS Part 4 perlu disesuaikan |
| C · Laporan + transaksi terbaru | Laporan dengan 5 transaksi terbaru di bawah ringkasan; "Lihat semua (N)" ke daftar penuh | Jawaban harian dan order terakhir dalam satu layar | Laporan makin panjang; daftar penuh tetap layar terpisah |

Catatan cek: hanya membaca kode dan uji logika dengan node (render nilai tiap varian × kondisi); belum dilihat tampilannya. Risiko: di huruf 1,5× kolom nama di tabel Per kasir menyempit (nama terpotong elipsis).

## 8. Keputusan — Arah B (18 Des 2026)

Pemilik repo memilih **B · satu layar Penjualan (Ringkasan | Transaksi)**, dengan permintaan agar bagian Ringkasan dari Rincian ke bawah lebih sederhana. Revisi:

- **Rincian** jadi satu baris abu: "Kotor · diskon · refund" + tautan **Rincian ›** yang membuka perhitungan lengkap (dan laba kotor). Default tertutup.
- **Tunai per kasir** (judul baru, keterangan "untuk cocok kas"): tiap kasir satu baris — nama (+ outlet bila Semua outlet) dan **tunai** di kanan, bilah porsi tosca tipis, lalu "N transaksi · bersih Rp…". Tabel 4 kolom dibuang, sehingga masalah kolom sempit di huruf 1,5× ikut hilang. Urut dari tunai terbesar.
- **Per outlet** memakai pola baris + bilah yang sama.
- **Produk terlaris**: 3 teratas, "Lihat 5 teratas" untuk sisanya; jumlah terjual ditulis "· 7 terjual".
- Antarbagian dipisah pita #F2F6F5 setinggi 8px (pola Part 4 B), bukan garis judul berulang.
- QRIS di luar kasir tetap baris terpisah di paling bawah.

Diperiksa lewat membaca kode dan uji logika dengan node; belum dilihat tampilannya.
