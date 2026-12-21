# Prompt serah-terima implementasi redesain (Part 1–5)

Dibuat 18 Des 2026. Salin satu blok prompt ke agent lain. Jalankan batch secara berurutan, dan mulai batch berikutnya hanya setelah batch sebelumnya di-review.

---

## Prompt Batch 1 — Komponen bersama + Part 1 Beranda + Part 5 Mode Kasir

```text
Kamu mengimplementasikan redesain UI/UX wondr Merchant (Expo / React Native, Expo Router, Zustand) untuk Batch 1. Desainnya sudah disetujui pemilik repo. Tugasmu menerjemahkannya ke kode, bukan mendesain ulang.

## Baca dulu (wajib, berurutan)
1. AGENTS.md dan docs/project-context.md — aturan repo dan gambaran aplikasi.
2. docs/ux-redesign/template-ui.md — aturan visual bersama. Ini mengikat.
3. docs/ux-redesign/part-1-beranda.md — baca bagian keputusan/revisi terakhir. Bagian paling bawah menimpa bagian di atasnya.
4. docs/ux-redesign/part-5-mode-kasir.md — sama: keputusan akhir adalah "Arah A + Riwayat 1" beserta revisi lanjutannya di bagian bawah.
5. docs/ux-redesign/beranda-arah-a.html — referensi visual statis Beranda (buka di browser).
6. docs/mobile-ux-audit.md — temuan T-* yang dirujuk md di atas. Akun mock: docs/mock-accounts.md.
Kanvas Claude Artifact yang ditautkan di md bersifat privat; jika tidak bisa dibuka, md adalah sumber kebenaran.

## Aturan keras
- Buat branch baru dari main, mis. `feat/ux-redesign-batch-1`. Jangan commit atau push kecuali pemilik repo memintanya.
- `.env` mengarah ke backend asli (`EXPO_PUBLIC_USE_MOCK=false`). JANGAN ubah `.env` dan JANGAN kirim data uji ke backend asli. Uji hanya dengan mock: `EXPO_PUBLIC_USE_MOCK=true npx expo start --port 8090` (port sendiri).
- Ada perubahan yang belum di-commit milik orang lain (docs/mobile-ux-audit*.md, docs/ux-redesign/). Jangan ubah, stash, atau revert.
- Jangan menaruh kredensial atau data merchant asli di kode, fixture, atau dokumen.
- Warna hanya dari token tema yang ada (teal #3DD5D0, tosca tua #0F6E6A, ink #12302D, lime #D7E84A, dark #1F2D2B, muted #4E605E, divider #EDF2F1, borderSoft #DCE5E4, success #0C7A52, danger #9E2A20, warning #8A5A00, surface #F1F6F5). Jangan membuat warna turunan baru. Font Plus Jakarta Sans.
- Pakai istilah aplikasi yang sudah ada (Transaksi hari ini, Terima Pembayaran, QRIS Statis, Settlement, Katalog, Riwayat).
- Jangan menulis hasil yang tidak diuji sebagai hasil uji.

## Lingkup
A. Komponen bersama (ambil dari template-ui.md, taruh di src/components/ sesuai pola repo):
   - Segmen pil (padding 4, garis borderSoft, aktif lime + teks ink).
   - Chip pil (garis borderSoft; terpilih lime). Dropdown filter memakai gaya chip, terpilih lime.
   - Baris datar (ikon/titik status, judul, keterangan, chevron/tautan, garis divider) sebagai pengganti banner/kartu kotak.
   - Stepper satu baris untuk jadwal settlement.
   - Kartu ringkasan dua bidang: atas tosca (angka utama), bawah putih selebar kartu dengan pemisah borderSoft. Tanpa ubin/pill/kotak di dalam kartu.
B. Part 1 Beranda (src/app/(main)/home.tsx dan komponennya) sesuai keputusan akhir di part-1-beranda.md, termasuk FAB QRIS bawah-tengah, stepper settlement, baris "Settlement berikutnya" di dalam kartu Transaksi hari ini, dan baris datar Kasir (POS).
C. Part 5 Mode Kasir (src/app/kasir/*) sesuai Arah A:
   - T-5: keypad tunai mulai kosong (checkout.tsx kini memanggil setCash(String(total))). Tambah "Uang pas" + nominal bulat berikutnya, umpan balik Kurang / Periksa lagi / Kembalian.
   - T-7: konfirmasi Keluar bila keranjang berisi ("Keluar dan buang N item?", utama "Tetap di sini", merah "Buang & keluar"). Lihat src/hooks/use-logout.ts.
   - T-6: "Transaksi baru" kembali ke katalog yang sama, tidak menumpuk instance (sekarang router.replace("/kasir")).
   - Header ringkas, segmen Katalog/[Nominal untuk OWNER]/Riwayat + tombol QRIS Statis, cari, chip kategori, grid ubin membulat (di keranjang: garis 2px teal).
   - Tombol bayar nonaktif bila keranjang kosong.
   - Riwayat: kartu ringkasan (atas tosca: "Hari ini · semua kasir", total, "✓ N transaksi berhasil"; bawah putih: "Kamu Rp… · N trx" | titik warning + "Menunggu bayar · N QR · Lihat ›" yang menyaring daftar). Kolom menunggu disembunyikan bila 0. Filter "Hari ini ▾" / "Semua status ▾" berupa chip lime.
   - Data: `kasirSummary` sudah memberi `today` dan `mine`. Hitungan menunggu bayar: cek apakah backend/mock memberi jumlah PENDING. Jika tidak ada, hitung dari daftar yang sudah dimuat dan catat sebagai keterbatasan. Jangan menebak kontrak API — cek di src/services/ dan dokumen API di docs/apidog/ serta docs/backend-gaps.md.

Di luar lingkup: Part 2 (QRIS/mutasi), Part 3 (settlement/outlet), Part 4 (POS admin), Part 6–8.

## Verifikasi
- `npm run typecheck` dan `npm run lint` harus lulus. Laporkan keluarannya apa adanya.
- Jalankan mock di port 8090 dan coba alur: Beranda; Mode Kasir → tambah produk → Checkout → Tunai (keypad kosong) → Bayar → Transaksi baru; QRIS → menunggu; Keluar dengan keranjang berisi; Riwayat → ketuk "Menunggu bayar". Uji juga ukuran huruf besar (1,5×) dan peran OWNER vs CASHIER.
- Pisahkan dengan jelas di laporan: yang diuji di perangkat/emulator, yang hanya dicek lewat kode, dan yang belum diuji.

## Laporan akhir
Tulis ringkas di docs/ux-redesign/implementasi-batch-1.md: file yang diubah, keputusan yang menyimpang dari md beserta alasannya, ketergantungan backend yang tersisa, hasil verifikasi.
```

---

## Prompt Batch 2 — Part 2 QRIS + mutasi (jalankan setelah Part 6 selesai didesain)

```text
Lanjutan redesain wondr Merchant, Batch 2. Aturan keras, cara uji, dan format laporan SAMA dengan Batch 1 (lihat docs/ux-redesign/handoff-implementasi.md, blok Batch 1). Komponen bersama Batch 1 sudah ada, jadi pakai ulang dan jangan duplikasi.

Baca: template-ui.md, part-2-qris-mutasi.md (keputusan akhir: Arah A), part-6 (bila sudah ada) untuk gaya filter/daftar transaksi.
Lingkup: layar QR untuk pelanggan, daftar QR aktif, mutasi/Riwayat Transaksi (baris dengan jam WIB, outlet, sumber, status titik + teks), perbaikan T-1, T-8, T-14.
Backend: tanpa `qrString` + `validityPeriod` di GET /payments/{id} untuk PENDING, QR hanya bisa dibuka ulang dari memori sesi di perangkat yang membuatnya. Implementasikan jalur tanpa-backend itu dan siapkan jalur dengan-backend di balik pengecekan field. Jangan mengarang field.
Branch: feat/ux-redesign-batch-2. Laporan: docs/ux-redesign/implementasi-batch-2.md.
```

---

## Prompt Batch 3 — Part 3 pencairan/outlet + Part 4 POS admin

```text
Lanjutan redesain wondr Merchant, Batch 3. Aturan keras, cara uji, dan format laporan SAMA dengan Batch 1 (docs/ux-redesign/handoff-implementasi.md). Pakai ulang komponen bersama.

Baca: template-ui.md, part-3-pencairan-outlet.md (keputusan: Arah C, linimasa), part-4-pos-admin.md (keputusan akhir: Arah B, "Perlu perhatian" sebagai bagian sendiri dipisah pita #F2F6F5, maks 3 baris + "Lihat semua").
Lingkup: settlement + outlet sesuai Arah C; POS admin (ringkasan penjualan POS hari ini, baris datar "Buka Mode Kasir", Perlu perhatian, produk/kategori/kasir/stok/form). Termasuk T-13: konfirmasi sebelum keluar dari form produk yang sudah diisi. Setelah simpan produk atau buat kasir, jangan merusak back stack.
Backend yang perlu dicek dulu (jangan dikarang): preflight sebelum outlet dinonaktifkan (pengganti sementara: GET /payments?status=PENDING&outletId=), total penjualan POS harian semua outlet, daftar stok menipis/habis, status login kasir. Bila belum ada, pakai pengganti yang dicatat di md dan laporkan sebagai keterbatasan.
Branch: feat/ux-redesign-batch-3. Laporan: docs/ux-redesign/implementasi-batch-3.md.
```
