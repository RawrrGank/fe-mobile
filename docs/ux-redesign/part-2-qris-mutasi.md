# Part 2 — Terima pembayaran QRIS dan cek riwayat transaksi

Status: analisis disetujui 18 Des 2026 · **Arah A dipilih** (sempat B) · prototipe di [kanvas Part 2](https://claude.ai/artifact/A4EckYygz6vznkktgczBtn) (artboard Alur), menunggu persetujuan akhir

Sumber: [Laporan audit](../mobile-ux-audit.md) (T-1, T-8, T-14, pencocokan API), [`qris.tsx`](../../src/components/payments/qris.tsx), [`transactions/index.tsx`](../../src/app/%28main%29/transactions/index.tsx), [`transactions/[id].tsx`](../../src/app/%28main%29/transactions/%5Bid%5D.tsx), [`payments.ts`](../../src/services/payments.ts), screenshot `qris-active`, `trx-pending-detail`, `trx-list`, `qris-amount-after-hwback`, `qris-headerback`, `order-qr-reopen`.

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **API** = ekspor Apidog · **PRD** = PRD v2.2. Titik masuk dari Beranda mengikuti Part 1 Arah A.

## 1. Tujuan pengguna

| | |
|---|---|
| Pengguna | Pemilik (OWNER). Kasir memakai alur order POS di Part 5. |
| Tugas | (a) Menampilkan QRIS Statis outlet. (b) Membuat QR bernominal lewat Terima Pembayaran, menunggu pelanggan membayar, dan tahu hasilnya. (c) Kalau keluar dari layar, kembali ke QR yang masih berlaku tanpa membuat tagihan ganda. (d) Mencocokkan pembayaran di Riwayat Transaksi dan detailnya. |
| Tanda berhasil | Pemilik melihat "Pembayaran berhasil" untuk tagihan yang benar. QR yang masih menunggu selalu bisa dibuka lagi, dibatalkan, atau dicek. Setiap pembayaran bisa ditemukan di riwayat lewat jam, nominal, outlet, dan sumber. |

## 2. Inventaris dan alur saat ini

| Item | Jenis | Titik masuk | Fungsi | Bukti |
|---|---|---|---|---|
| `/qris` QRIS Statis | Layar | Beranda (FAB, sekarang tombol QRIS Statis) | QR outlet, pilih outlet, Unduh/Bagikan, PDF (live), simulasi bayar (mock), footer "Buat QRIS Dinamis" | Perangkat, Kode |
| Formulir nominal ("QRIS Dinamis") | Layar dalam `/qris` | Terima Pembayaran / footer statis | Pilih outlet aktif, keypad, batas min–maks dari `/reference/nominal-limits`, catatan opsional (40), "Buat QR" | Perangkat, Kode |
| QR aktif ("QRIS Dinamis") | Layar dalam `/qris` | Setelah Buat QR | Status, nominal, outlet, QR, hitung mundur, polling 1,5 dtk, Cek Pembayaran, Batalkan QR (konfirmasi inline), Buat QR Baru setelah tidak aktif | Perangkat (menunggu), Kode |
| Status QR | Kondisi | QR aktif | PENDING "Menunggu pembayaran", SUCCESS "Pembayaran berhasil" (Selesai → Beranda, Lihat Detail), EXPIRED/waktu habis "Kedaluwarsa", CANCELLED "Dibatalkan", NEEDS_REVIEW "Dalam pemeriksaan" | Kode (bayar, batal, kedaluwarsa belum diuji perangkat) |
| `/transactions` "Riwayat Transaksi" | Layar | Beranda "Lihat Semua Transaksi" | Chip sumber (4), Status (default Berhasil), Periode WIB, filter outlet, daftar 20/halaman, Muat Lebih Banyak | Perangkat, Kode |
| `/transactions/[id]` | Layar | Riwayat / Beranda / setelah berhasil | Sumber, nominal, status, outlet, NMID, ID, metode, waktu, referensi, order, MDR, dana bersih, Lihat settlement | Perangkat (menunggu), Kode |

Alur utama sekarang: Beranda → Terima Pembayaran → formulir nominal → Buat QR → QR aktif → (pelanggan bayar) → "Pembayaran berhasil" → Selesai (Beranda) atau Lihat Detail Transaksi.

Alur keluar sekarang (Perangkat + Kode):
- QR aktif → Back header → QRIS Statis. QR aktif → Back Android → Beranda. Dalam kedua kasus QR tidak bisa dibuka lagi.
- Formulir nominal → Back Android → Beranda, nominal hilang (T-8). Back header → QRIS Statis.
- Riwayat (filter Menunggu) → detail → hanya data teks, tanpa QR, Cek, atau Batalkan (T-1).

## 3. Prioritas UX

### P1 · QR yang masih berlaku hilang setelah keluar (T-1)

- **Kapan:** Pemilik menekan Back, membuka notifikasi, atau pindah aplikasi saat QR menunggu.
- **Dampak:** QR tidak bisa ditampilkan lagi ke pelanggan atau dibatalkan. Pemilik membuat QR baru sehingga muncul tagihan ganda; QR lama tetap bisa dibayar sampai kedaluwarsa.
- **Bukti:** Perangkat (`qris-active`, `trx-pending-detail`). API: `GET /payments/{id}` untuk PENDING tidak mendokumentasikan `qrString`, dan `validityPeriod` opsional/nullable. Endpoint inquiry dan cancel tersedia. Pola yang sudah berhasil: order POS bisa dibuka lagi dari Riwayat Kasir (`order-qr-reopen`).
- **Perlu diverifikasi:** bayar, batal, dan kedaluwarsa pada perangkat; perilaku saat aplikasi dimuat ulang.

### P2 · Arah Back tidak konsisten dan nominal hilang (T-8)

- **Kapan:** dari formulir atau QR aktif, Back header ke QRIS Statis, sedangkan Back Android ke Beranda.
- **Dampak:** Pemilik tidak bisa menebak ke mana Back membawanya, dan harus mengetik ulang nominal.
- **Bukti:** Perangkat (`qris-amount-after-hwback`, `qris-headerback`). Kode: `ManualQris onBack={openStatic}`, sedangkan Back sistem keluar dari rute `/qris`.
- **Perlu diverifikasi:** gestur Back iOS.

### P3 · Riwayat sulit dipakai untuk mencocokkan pembayaran (T-14)

- **Kapan:** Pemilik mencari pembayaran tertentu ("tadi Rp45.000 jam 1-an").
- **Dampak:**
  - Baris hanya menampilkan sumber, tanggal, dan status, tanpa jam dan pembayar. Judul baris adalah sumber, sehingga semua baris tampak sama (`trx-list`).
  - QR yang masih menunggu tersembunyi karena status default "Berhasil", jadi perlu mengganti filter dulu.
  - Satu sumber punya tiga nama: "QR Dinamis" di Beranda (`qris-amount-after-hwback`), "QRIS Dinamis" di riwayat, dan "Terima Pembayaran" di tombol.
  - Detail pembayaran yang belum berhasil tidak punya aksi.
- **Bukti:** Perangkat (`trx-list`, `trx-pending-detail`); Kode (`sourceLabel.TERIMA_PEMBAYARAN = "QRIS Dinamis"`, baris memakai `dateLong` tanpa jam). Default "Berhasil" sesuai PRD QR-10, jadi bukan bug, tetapi akses ke QR menunggu tetap perlu jalan pintas.
- **Perlu diverifikasi:** data pembayar pada live (`payer` hanya untuk sukses), detail sukses pada perangkat.

## 4. Usulan desain

### Alur utama

1. **Beranda → Terima Pembayaran → formulir nominal.** Outlet dipilih seperti Part 1. Nominal besar, catatan opsional, batas min–maks inline.
2. **Buat QR → layar QR aktif.** Urutan isi: status + hitung mundur besar, QR, nominal, outlet, catatan. Aksi: Cek Pembayaran, Batalkan QR (dialog konfirmasi), Tutup.
3. **Berhasil.** Layar hijau "Pembayaran berhasil": nominal, pembayar, jam, outlet. Aksi: Selesai (Beranda), Lihat Detail, Terima pembayaran lagi.

### Keluar dan kembali (T-1, T-8)

- **Satu aturan Back:** header dan sistem sama-sama kembali ke layar asal (Beranda).
- **Formulir:** nominal yang belum dibuat QR-nya disimpan sebagai draf selama sesi, lalu muncul lagi saat Terima Pembayaran dibuka kembali. Tidak perlu dialog.
- **QR aktif:** Back tidak membatalkan QR. Toast "QR Rp25.000 masih aktif · buka lagi dari Beranda". QR tetap bisa ditemukan di dua tempat:
  - 🆕 **Beranda:** baris "2 QR menunggu pembayaran" di atas kartu Transaksi hari ini (tambahan pada Part 1; perlu persetujuan) → daftar QR menunggu → buka QR yang sama dengan sisa waktu.
  - **Riwayat Transaksi:** bagian "Menunggu pembayaran" disematkan di atas daftar, tanpa mengganti filter.
- **Dua tingkat pemulihan:**
  - **Tanpa backend (bisa sekarang):** QR yang dibuat di perangkat ini disimpan di memori sesi (store) berikut `qrString` dan `validityPeriod` dari respons pembuatan. Bisa dibuka lagi sampai aplikasi ditutup.
  - ⚠️ **Dengan backend:** `GET /payments/{id}` mengembalikan `qrString` + `validityPeriod` untuk PENDING, sehingga QR bisa dibuka dari mana saja, setelah muat ulang, atau dari perangkat lain. Sampai itu tersedia, detail PENDING tanpa QR tetap menampilkan sisa waktu (jika `validityPeriod` ada), **Cek Pembayaran**, dan **Batalkan QR**, karena keduanya hanya butuh `paymentId`.

### Status sesuai aturan aplikasi

| Status | Tampilan | Aksi |
|---|---|---|
| Menunggu | Hitung mundur, QR | Cek, Batalkan (konfirmasi), Tutup |
| Berhasil | Centang hijau, pembayar, jam | Selesai, Lihat Detail, Terima pembayaran lagi |
| Kedaluwarsa | QR disembunyikan, "Pelanggan tidak bisa membayar QR ini lagi" | Buat QR baru (nominal & outlet sama 🆕), Cek sekali lagi |
| Dibatalkan | Siapa dan kapan dibatalkan (jika ada) | Buat QR baru |
| Dalam pemeriksaan | "Pembayaran masuk setelah QR berakhir dan sedang diperiksa" (QR-14) | Lihat detail, Bantuan |
| Gagal cek / jaringan | Pesan inline + Coba lagi; status tidak diubah | — |

### Riwayat Transaksi

- Judul tetap "Riwayat Transaksi" (sesuai tombol "Lihat Semua Transaksi").
- Baris memuat: pembayar/aplikasi (atau sumber bila pembayar belum ada), **jam WIB**, outlet, sumber, nominal, dan status berupa label + warna.
- Label sumber diseragamkan: **QRIS Statis · Terima Pembayaran · Kasir (POS)**.
- Filter dipadatkan menjadi satu baris chip (Outlet · Status · Periode · Sumber) yang membuka sheet, plus ringkasan filter aktif dan Reset (pola T-24).
- Pengelompokan per tanggal (Hari ini, Kemarin, …).
- Bagian "Menunggu pembayaran" disematkan di atas bila ada.

### Detail transaksi

- **Berhasil:** data yang ada sekarang dalam urutan kebutuhan (nominal, status, pembayar, jam, outlet, sumber, lalu referensi/MDR/settlement).
- **Menunggu:** QR + aksi (jika data tersedia), atau fallback Cek/Batalkan.
- **Kedaluwarsa, Dibatalkan, Dalam pemeriksaan:** penjelasan + aksi seperti tabel di atas.

### Bergantung pada keputusan

- ⚠️ **Backend:** `qrString` + `validityPeriod` pada detail PENDING, atau endpoint buka ulang khusus OWNER (keputusan "Pemulihan QR" di audit).
- 🆕 **PM:** baris "QR menunggu" di Beranda, "Buat QR baru dengan nominal sama", dan draf nominal per sesi.
- **PM:** mengganti label sumber "QRIS Dinamis" menjadi "Terima Pembayaran" (cukup perubahan `sourceLabel`).

## 5. Cakupan Artifact

Satu prototipe ponsel (gaya Arah A) di kanvas Part 2, dengan Tweaks: ukuran huruf, **Kontrak backend (QR tersedia di detail: ya/tidak)**, dan percepatan waktu.

1. **Terima pembayaran sampai berhasil:** Beranda → Terima Pembayaran → nominal → QR aktif → Simulasikan bayar → Pembayaran berhasil → Lihat Detail.
2. **Keluar lalu kembali (T-1, T-8):** QR aktif → Back → Beranda menampilkan "1 QR menunggu" → buka QR yang sama dengan sisa waktu. Back dari formulir → buka lagi, nominal masih ada.
3. **Kedaluwarsa dan batal:** percepat waktu → Kedaluwarsa → Buat QR baru dengan nominal sama. Batalkan dengan konfirmasi → Dibatalkan.
4. **Cocokkan di Riwayat:** bagian Menunggu di atas, baris dengan jam dan pembayar, filter chip + Reset, detail per status. Dengan Tweak "QR tidak tersedia", detail Menunggu menampilkan fallback Cek/Batalkan.
5. QRIS Statis dengan simulasi bayar → muncul di Riwayat. Status "Dalam pemeriksaan" bisa dilihat dari data contoh.

Data fiktif mengikuti Part 1 (Kopi Senja – Tebet/Bintaro/Kemang).

## Tiga arah pembanding — 18 Des 2026

User menyetujui analisis dan meminta 3 contoh desain. Ketiganya memakai gaya Arah A Part 1 (Beranda, kartu teal, istilah aplikasi) dan perilaku yang sama: satu aturan Back, draf nominal, toast "QR masih aktif", status lengkap, dialog Batalkan, "Buat QR baru" dengan nominal sama, label sumber seragam, jam WIB di setiap baris, dan filter chip + Reset. Perbedaannya ada pada cara QR yang menunggu ditemukan lagi dan susunan riwayat.

| Arah | Menemukan lagi QR | Layar QR | Riwayat | Kelebihan | Risiko |
|---|---|---|---|---|---|
| **A · Banner + bagian Menunggu** | Banner kuning di atas kartu Beranda ("1 QR menunggu pembayaran · sisa 8:00"). Jika lebih dari satu, membuka Riwayat. | Kartu seperti aplikasi sekarang: status, nominal, outlet, QR, hitung mundur | Bagian "Menunggu pembayaran" disematkan di atas daftar; status default Berhasil (QR-10) | Paling dekat dengan usulan analisis; terlihat langsung saat membuka Beranda | Banner menambah satu elemen di Beranda (Part 1) |
| **B · Daftar QR aktif** | Tombol "QR aktif · N menunggu" di kartu Beranda membuka layar khusus, satu kartu per QR dengan sisa waktu | Mode pelanggan: nominal besar, QR lebih besar, bilah sisa waktu, tombol Tutup (X) | Daftar biasa; QR menunggu tampil lewat filter Status | Cocok untuk beberapa QR aktif sekaligus (QR-09); QR mudah dipindai | Satu layar tambahan; QR menunggu tidak terlihat di Riwayat default |
| **C · Satu layar per pembayaran** | Tidak ada elemen baru di Beranda. Toast dengan tombol "Buka" dan tab "Menunggu (N)" di Riwayat. | QR dan detail digabung dalam layar "Pembayaran"; status berubah di tempat (menunggu → berhasil) | Tab Berhasil · Menunggu · Lainnya, ditambah chip outlet/tanggal/sumber | Sesuai rekomendasi audit "QR punya rute sendiri per ID"; satu layar untuk semua status | Beranda tidak mengingatkan QR yang menunggu; perlu dua ketukan |

Data contoh: QR Bintaro Rp60.000 dibuat di perangkat lain (untuk mencoba Tweak kontrak backend), serta transaksi Dalam pemeriksaan, Kedaluwarsa, dan Dibatalkan.

### Revisi Beranda — 18 Des 2026

Feedback user: tombol Terima Pembayaran/QRIS Statis dan banner "QR menunggu" berbentuk kotak membulat terasa "terlalu AI". QRIS sebaiknya kembali menjadi tombol mengambang di bawah tengah seperti di aplikasi.

- QRIS Statis dibuka lewat **tombol mengambang "QRIS"** di bawah tengah: pil gelap dengan ikon QR, sama seperti `styles.fab` di `home.tsx`.
- **Terima Pembayaran** menjadi baris datar di dalam kartu Transaksi hari ini (ikon QR, label, keterangan, chevron, garis pemisah). Tidak lagi berupa kotak.
- **QR menunggu** (A) dan **QR aktif** (B) menjadi baris datar di bawahnya dengan titik kuning. Tidak ada latar atau kotak terpisah.
- Toast digeser ke atas agar tidak tertutup tombol QRIS.
- Akibatnya, Beranda A dan B kini hampir sama. Bedanya hanya pada tujuan ketukan: A membuka QR atau Riwayat, B membuka daftar QR aktif.
- Revisi ini juga berlaku untuk Beranda Part 1 (BerandaA masih memakai dua tombol). Prototipe Part 1 belum diubah.

## Keputusan — Arah B dipilih (18 Des 2026)

User memilih **Arah B (Daftar QR aktif)** dan meminta "Lihat Semua Transaksi" dipindah ke sebelah judul Transaksi terakhir.

| Perubahan | Alasan |
|---|---|
| "Lihat Semua Transaksi" kini berupa tautan di kanan judul **Transaksi terakhir** | Permintaan user; letaknya dekat daftar yang dilanjutkan |
| Kartu Transaksi hari ini tinggal berisi angka, baris **Terima Pembayaran**, dan baris **QR aktif** (hanya muncul jika ada QR menunggu) | Lebih ringkas, tanpa tombol kotak |
| Toast setelah menutup QR: "QR Rp… masih aktif. Ada di QR aktif." dengan tombol **Lihat** yang membuka daftar QR aktif | Mengembalikan pengguna ke QR tanpa harus mencarinya |
| Riwayat Transaksi menampilkan baris **QR aktif · N menunggu** di atas daftar jika filter status Berhasil | Status default di Riwayat adalah Berhasil (QR-10), sehingga QR yang menunggu tidak hilang dari pandangan |

Tetap dari B: layar QR untuk pelanggan (nominal besar, QR besar, bilah sisa waktu, tombol Tutup ✕ yang membiarkan QR tetap aktif), daftar QR aktif per QR, layar Pembayaran berhasil terpisah, dan detail cadangan (Cek dan Batalkan) jika backend tidak mengirim `qrString`.

Masih menunggu keputusan:
- **PM:** baris QR aktif di Beranda (🆕), "Buat QR baru dengan nominal sama" (🆕), draf nominal per sesi, penggantian label sumber (QR Dinamis → Terima Pembayaran).
- **Backend:** `qrString` dan `validityPeriod` di `GET /payments/{id}` untuk transaksi PENDING. Tanpa itu, QR yang dibuat di perangkat lain hanya bisa dicek atau dibatalkan, tidak bisa ditampilkan lagi.
- Beranda Part 1 perlu disamakan (tombol QRIS mengambang, baris Terima Pembayaran, posisi Lihat Semua Transaksi).

## Keputusan akhir — Arah A (18 Des 2026)

User mengganti pilihan dari B ke **Arah A**. Perubahan Beranda dari revisi sebelumnya tetap dipakai: tombol QRIS mengambang, Terima Pembayaran sebagai baris datar, dan Lihat Semua Transaksi di sebelah judul Transaksi terakhir.

- Kartu Transaksi hari ini: baris **Terima Pembayaran**, lalu baris **"N QR menunggu pembayaran"** (titik kuning, nominal · outlet · sisa waktu, tombol Buka). Baris kedua hanya muncul jika ada QR menunggu. Jika hanya satu QR, Buka langsung membuka QR tersebut; jika lebih dari satu, Buka membuka Riwayat.
- Layar QR memakai kartu seperti aplikasi sekarang. Back mengembalikan ke Beranda dan QR tetap aktif.
- Toast: "QR Rp… masih aktif. Ada di Beranda." dengan tombol **Buka** untuk kembali ke QR.
- Riwayat Transaksi: bagian **Menunggu pembayaran** disematkan di atas daftar, dan status default tetap Berhasil.
- Bagian "Masih menunggu keputusan" di atas tetap berlaku. Satu-satunya yang berubah: "baris QR aktif" kini menjadi "baris QR menunggu" di Beranda.

### Revisi layar nominal Terima Pembayaran — 18 Des 2026

Feedback user: terlalu banyak ruang kosong di bawah keypad, dan tombol angka berbentuk kotak membulat.

- Outlet kini satu baris datar ("Outlet Kopi Senja – Tebet · Ganti") dengan garis bawah, tanpa kotak.
- **Nominal tagihan** berada di tengah ruang yang tersisa, dengan ukuran huruf lebih besar (3em).
- Keypad dibuat **selebar layar dan menempel di bawah**, tepat di atas tombol Buat QR. Tombol angka berupa sel datar putih yang dipisah garis tipis (grid), tinggi 68 px, tanpa sudut membulat.
- Revisi lanjutan: keypad **tanpa garis**. Angka langsung di atas latar putih, seperti isian nominal di Mode Kasir. Saat ditekan, muncul sorotan abu-abu muda berbentuk pil.
