# Implementasi Batch 1 — Laporan

Branch: `feat/ux-redesign-batch-1` (dari `main`). Tidak ada commit/push. `.env` tidak diubah. Tidak ada perubahan native/library/app.json, jadi **tidak perlu APK baru**.

## File yang berubah

Komponen bersama (baru, diekspor lewat `src/components/ui/index.ts`):
- `molecules/segmented.tsx` — segment pill (lime aktif).
- `molecules/flat-row.tsx` — baris datar (ikon/dot, judul, caption, chevron/link, divider).
- `molecules/schedule-stepper.tsx` — stepper settlement satu baris.
- `molecules/summary-card.tsx` — kartu dua zona (atas teal, bawah putih + garis `borderSoft`).
- `organisms/keypad.tsx` — keypad angka 3×4.
- `molecules/list.tsx` — `Chip` dapat `dropdown` dan `testID`; teks terpilih kini `ink`.

Layar dan logika:
- `src/app/(main)/home.tsx`, `src/components/home/revenue-chart.tsx` — Part 1.
- `src/app/kasir/index.tsx`, `checkout.tsx`, `order/[id].tsx` — Part 5.
- `src/components/pos/order-date-filter.tsx` — prop `chip` (mode chip + BottomSheet).
- `src/hooks/use-logout.ts` — konfirmasi buang keranjang (T-7).
- `src/services/kasir-summary.ts` — menambah `pending`.

## Deviasi dari md dan alasannya

- Segmen **Nominal** tampil untuk OWNER, dan untuk CASHIER hanya di mock (`canUseNominal = !cashier || useMock`). Md meminta OWNER saja; kebijakan CASHIER belum diputuskan PM, jadi perilaku lama dipertahankan di mock.
- Label sel kiri kartu Riwayat: "Kamu · QRIS" (bukan "Kamu"), karena `mine` hanya menghitung QRIS. Label atas CASHIER: "Hari ini · transaksimu".
- Format jam "17:00" (format aplikasi), bukan "17.00" seperti md.
- Layar uang tunai berupa `Modal` layar penuh di `checkout.tsx` (bukan BottomSheet), supaya keypad cukup ruang.
- Ganti outlet di Mode Kasir mengosongkan keranjang (menghindari item outlet lain).
- Teks `Chip` terpilih diubah ke `ink` (sebelumnya `limeInk`) agar sesuai aturan lime + ink.

## Belum dikerjakan / di luar lingkup

- Redesain visual Checkout (baris keranjang datar, tautan "Tambah diskon") — hanya keypad tunai yang diubah.
- Layar order selain T-6 ("Transaksi baru").
- Item Part 2: pemilih outlet QR untuk "Semua outlet", Back dari form nominal ke Beranda (T-8).
- Part 3, 4, 6–8.

## Ketergantungan backend

- **Jumlah "Menunggu bayar"**: tidak ada endpoint khusus. Dihitung dari `meta.total` pada `orders.list({status: "PENDING", dateFrom, dateTo})` untuk hari ini. Cakupan kasir ditentukan server. Bila gagal, kolom disembunyikan. Perlu konfirmasi backend apakah `meta.total` akurat dan apakah perlu endpoint ringkasan.
- Semantik `kasirSummary.mine` (saat ini hanya QRIS) perlu dikonfirmasi.
- Nominal untuk CASHIER: keputusan PM.
- Batas atas `cashReceived`: saat ini hanya peringatan klien ("Periksa lagi" bila > 10× total dan > Rp200.000, digit dibatasi 9). Batas sebenarnya perlu dari backend/PM.

## Verifikasi

`npm run typecheck`: lolos, tanpa keluaran error.
`npm run lint`: lolos, tanpa temuan (hanya baris `env: load .env`).

### Diuji di emulator (Android Pixel_4_API_35, Expo Go, mock port 8090, akun OWNER)
- Login OWNER; Beranda baru (segment, kartu Transaksi hari ini, baris Terima Pembayaran dan Settlement berikutnya, baris Kasir (POS) datar, header chart bertumpuk, FAB tengah bawah).
- Tab Settlement: stepper dan kartu "Total settlement terakhir".
- Mode Kasir: header ringkas, segment 3 tab, EmptyState "Pilih outlet", sheet outlet, katalog (kartu terpilih border teal), keranjang.
- Checkout → Tunai: keypad mulai kosong, "Uang pas" + dua nominal berikutnya, "Kurang Rp6.000" (Rp50.000), "Kembalian Rp44.000" (Rp100.000), tombol Bayar nonaktif saat kosong/kurang.
- Bayar → layar order → "Transaksi baru" kembali ke katalog yang sama (T-6). Terlihat 6 transaksi di Riwayat sesudah beberapa kali putaran, tanpa tumpukan layar yang tampak.
- QRIS → pesanan menunggu: muncul di Riwayat sebagai "Menunggu pembayaran".
- Riwayat: kartu dua zona (Rp174.000, 5 transaksi berhasil, "Kamu · QRIS Rp0 · 0 trx", "Menunggu bayar 1 QR · Lihat ›"); ketuk "Lihat ›" memfilter daftar ke 1 transaksi PENDING dan chip berganti "Menunggu bayar".
- Keluar dengan keranjang berisi (dari Profil): dialog "Keluar dan buang 1 item?"; "Tetap di sini" tetap di Profil; "Buang & keluar" kembali ke login.

### Hanya dicek lewat kode (belum dilihat di perangkat)
- Kolom "Menunggu bayar" disembunyikan saat 0 atau gagal; baris error "Ringkasan gagal dimuat".
- Peringatan "Periksa lagi" pada nominal tunai sangat besar.
- Sheet outlet di Beranda, ketuk bar chart, tombol "Coba lagi" chart, state akun ditangguhkan, kasus satu outlet.
- Chip status di Riwayat selain opsi PENDING, dan chip tanggal dengan rentang kustom.
- Tombol Keluar (ikon X) di header Kasir; hanya jalur Profil → Keluar yang dicoba.

### Tidak diuji
- **Peran CASHIER** (login `k7q2.andi`) — tidak sempat.
- **Font 1.5×** — emulator macet (System UI tidak merespons) setelah skala diubah, jadi tampilan tidak sempat diperiksa. Skala dikembalikan ke 1.0. Layout memakai `flexWrap`/scroll horizontal, tetapi itu belum dibuktikan.
- Backend asli, iOS, perangkat fisik.
- Alur lengkap QRIS sampai lunas dari layar order (hanya sampai status menunggu).

## Catatan
- `docs/mobile-ux-audit*.md` dan `docs/ux-redesign/*` milik orang lain tidak diubah; berkas ini baru.
- Server Metro port 8090 yang saya jalankan sudah dihentikan.
