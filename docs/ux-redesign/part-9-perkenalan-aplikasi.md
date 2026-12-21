# Part 9 — Layar perkenalan sebelum Masuk

Status: Arah A dipilih; Part 9 selesai · 18 Des 2026

Sumber: permintaan pemilik repo 18 Des 2026 (3 tangkapan layar acuan: logo, bilah progres bersegmen, judul, deskripsi, ilustrasi, tombol "Daftar Jadi Merchant" dan "Masuk"); PRD v2.2 (§1 ruang lingkup, QR, PRD-04/05/06, MO, STL-02/04, ANL-01/02/04, NOTIF); [`src/app/index.tsx`](../../src/app/index.tsx) (splash 3,2 detik lalu `/login`). Layar Masuk **tidak diubah** (keputusan Part 8).

Label bukti: **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2 · **Acuan** = tangkapan layar dari pemilik repo. Analisis dari membaca kode dan dokumen; tidak ada uji perangkat.

## 1. Tujuan pengguna

- **Calon merchant (pengguna baru):** dalam beberapa detik paham apa yang didapat — terima QRIS, POS dengan stok otomatis, banyak outlet, pantau bisnis — lalu memilih Daftar atau Masuk.
- **Pemilik / kasir yang sudah punya akun:** tidak terhalang; satu ketukan ke Masuk.

## 2. Kondisi saat ini

| Langkah | Sekarang (Kode) |
|---|---|
| Buka aplikasi | Splash animasi 3,2 detik |
| Setelah splash | Langsung `/login`; "Daftar jadi merchant" hanya tautan kecil di bawah tombol Masuk |
| Nilai produk | Hanya tagline "Terima QRIS dan pantau penjualan tokomu." di pita login; POS, stok otomatis, multi outlet, dan analitik tidak diperkenalkan |

## 3. Prioritas UX (maks. 3)

### P1 — Nilai utama produk tidak pernah diperkenalkan
- **Bukti:** Kode (`index.tsx` → `/login`); PRD §1 (fokus prototipe: POS tertanam, stok, multi outlet, dashboard).
- **Usulan:** 4 slide perkenalan, isi dari PRD (bukan klaim baru):

| # | Judul | Deskripsi | Dasar PRD |
|---|---|---|---|
| 1 | Terima pembayaran QRIS dengan mudah | Tempel QRIS statis di tiap outlet, atau buat QR dengan nominal khusus untuk langsung di-scan pelanggan. | QR statis per outlet, Terima Pembayaran |
| 2 | Kasir dengan stok otomatis | Stok berkurang sendiri setiap transaksi lunas, tunai maupun QRIS. Dapat peringatan saat stok menipis. | Mode Kasir, PRD-04/05/06 |
| 3 | Kelola banyak outlet | Atur QRIS, kasir, dan rekening pencairan per outlet. Dana dicairkan otomatis per outlet. | MO (§3.15), CSH-04, STL-02 |
| 4 | Pantau performa bisnismu | Lihat uang masuk, jam ramai, dan laporan penjualan per outlet. Dapat notifikasi setiap pembayaran masuk. | ANL-01/02/04, laporan POS, NOTIF |

### P2 — Daftar kalah menonjol dari Masuk
- **Bukti:** Kode (`login.tsx`: tautan kecil di footer). **Acuan:** dua tombol setara di bawah.
- **Usulan:** "Daftar Jadi Merchant" (tosca, utama) + "Masuk" (garis), tetap di bawah di semua slide.

### P3 — Jangan menghalangi pengguna lama
- **Usulan:**
  - Hanya tampil pada pembukaan pertama (penanda disimpan lokal di perangkat); sesudahnya splash → Masuk seperti sekarang. Sesi aktif tetap langsung ke Beranda/Mode Kasir (TODO di `index.tsx`).
  - Geser kiri/kanan dan ketuk sisi layar untuk pindah; bilah progres bersegmen maju otomatis ±5 detik per slide, berhenti saat disentuh, dan **tidak** maju otomatis bila Reduce Motion aktif.
  - Setelah keluar dari pendaftaran atau Masuk lalu kembali, perkenalan tidak muncul lagi.

## 4. Kasus tepi

Huruf 1,5× (judul 2 baris, deskripsi 3–4 baris, ilustrasi mengecil, tombol tetap terlihat); layar pendek; pembaca layar (slide diumumkan "1 dari 4", tombol Jeda/Lanjut untuk maju otomatis); tombol Back Android di slide pertama menutup aplikasi.

## 5. Lingkup Artifact (Tahap 2)

Satu kanvas, 3 arah, 390×844, Bahasa Indonesia. Ilustrasi digambar sendiri dari elemen UI aplikasi (kartu QRIS, chip stok, kartu outlet, grafik) dengan palet aplikasi — tidak menyalin ilustrasi karakter dari acuan. Tweaks: ukuran huruf, maju otomatis on/off.

- **A · Mengikuti acuan:** latar putih, logo atas, progres bersegmen, judul + deskripsi, ilustrasi di kartu tosca, dua tombol di bawah.
- **B · Pita tosca seperti layar Masuk:** ilustrasi di pita tosca tua atas, lembar putih membulat berisi judul, deskripsi, titik halaman, dan tombol — menyambung visual layar Masuk.
- **C · Ilustrasi penuh + teks bawah:** ilustrasi besar setinggi ±55% layar, progres di atas ilustrasi, teks dan tombol di bawah; tombol "Lewati" ke slide terakhir.

## 6. Pertanyaan terbuka

- ~~4 slide atau 3?~~ Diputuskan 18 Des: 4 slide.

## 7. Tiga arah pembanding (kanvas)

Kanvas: https://claude.ai/artifact/EEW5BVStjrqRuUDtu4r6ao (slug 6b29634d-4b87-4c83-b6d7-4c6cccbae674). `Alur.dc.html` dengan prop `varian` A/B/C; `ArahB`/`ArahC` membungkusnya. Tweaks: ukuran huruf, maju otomatis.

Sama di ketiga arah: 4 slide dari §3; ilustrasi dari elemen UI aplikasi (HP dengan QRIS + chip "Rp50.000" + "Pembayaran diterima"; order lunas dengan stok 14→12 + "Stok berkurang otomatis" + "Croissant tinggal 3"; kartu outlet Kemang/Senopati/BSD + "Dana cair otomatis per outlet"; grafik uang masuk 7 hari + "Rp22.000 masuk"); maju otomatis 5 detik, berhenti saat layar ditahan, tombol Jeda/Lanjutkan, tidak maju bila Reduce Motion; geser atau ketuk sisi ilustrasi; slide 4 tidak berulang; "Daftar Jadi Merchant" (tosca) + "Masuk" (garis).

| Arah | Tampilan | Kelebihan | Risiko |
|---|---|---|---|
| A · Mengikuti acuan | Putih; logo, progres bersegmen, judul + deskripsi di atas, ilustrasi di kartu tosca | Paling dekat dengan acuan; teks dibaca lebih dulu | Ruang ilustrasi paling kecil di huruf 1,5× |
| B · Pita tosca | Logo putih + ilustrasi di pita tosca tua; lembar putih membulat berisi titik halaman, Jeda, judul, deskripsi, tombol | Menyambung visual splash dan layar Masuk | Progres berupa titik, kurang jelas sebagai hitung mundur |
| C · Ilustrasi besar | Area tosca ±55% dengan progres dan "Lewati"; teks dan tombol di bawah | Ilustrasi paling menonjol; "Lewati" ke slide terakhir | Tombol Lewati menambah satu pilihan lagi di layar |

Catatan cek: membaca kode dan uji logika dengan node (tiap varian × ukuran huruf: maju otomatis, Lewati, berhenti di slide 4, Jeda); belum dilihat tampilannya.

**Revisi 18 Des:** atas permintaan pemilik repo, ilustrasi diganti gaya karakter datar (flat vector) seperti acuan — digambar baru dalam SVG, tidak menyalin karakter acuan: (1) pemilik toko berapron memegang ponsel QRIS + chip Rp50.000, (2) kasir di meja dengan tablet "Lunas ✓", rak produk dan kartu "Stok 12 → 11", (3) pemilik berhijab dengan tiga outlet terhubung garis putus-putus + "Dana cair otomatis", (4) pemilik memegang ponsel di depan papan grafik uang masuk + lonceng + "Rp22.000 masuk". Warna kulit (#E9B48C, #B97A4F) satu-satunya warna di luar palet, khusus ilustrasi. Untuk aplikasi, ilustrasi final sebaiknya dibuat ilustrator lalu diekspor SVG/PNG.

## 8. Keputusan — Arah A (18 Des 2026)

Pemilik repo memilih **A · mengikuti acuan**: latar putih, logo, progres bersegmen, judul + deskripsi di atas, ilustrasi karakter di kartu tosca, "Daftar Jadi Merchant" + "Masuk" di bawah; 4 slide; tampil hanya pada pembukaan pertama; layar Masuk tidak diubah.
