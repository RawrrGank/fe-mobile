# Implementasi Batch 2 — Laporan

Branch: `feat/ux-redesign-batch-2` (dari HEAD `04f4b53`, yaitu Batch 1 yang sudah di-commit pemilik repo). Tidak ada commit/push. `.env` tidak diubah. Tidak ada perubahan native/library/app.json, jadi **tidak perlu APK baru**.

Lingkup: Part 2 (QRIS + Riwayat Transaksi), keputusan akhir **Arah A**, plus T-1, T-8, T-14.

## File yang berubah

Baru:
- `src/store/active-qr-store.ts` — memori sesi: QR yang dibuat di perangkat ini (`qrString`, `validityPeriod`, catatan) dan draf nominal. Dikosongkan saat logout.
- `src/components/payments/dynamic-payment.tsx` — layar QR untuk pelanggan, semua status (menunggu, berhasil, kedaluwarsa, dibatalkan, dalam pemeriksaan). Dipindah dari `qris.tsx`.
- `src/components/payments/payment-qr-screen.tsx` + rute `src/app/(main)/qr/[id].tsx` — membuka QR milik satu pembayaran.
- `src/components/payments/pending-qr-row.tsx` — baris "N QR menunggu pembayaran" di Beranda.
- `src/components/payments/status-text.tsx` — titik + teks status.

Diubah:
- `src/components/payments/qris.tsx` — formulir Terima Pembayaran, aturan Back, draf nominal, buat QR → simpan ke store.
- `src/app/(main)/qris.tsx` — param `amount` (nominal terisi untuk "Buat QR baru").
- `src/app/(main)/transactions/index.tsx` — Riwayat: chip, Reset, bagian Menunggu, pengelompokan tanggal, baris baru.
- `src/app/(main)/transactions/[id].tsx` — detail per status.
- `src/app/(main)/home.tsx` — memasang `PendingQrRow` dan label sumber.
- `src/services/payments.ts` — label sumber; field opsional `qrString` dan `validityPeriod` pada `PaymentDetail`.
- `src/components/home/payment-row.tsx`, `src/mocks/payments.ts`, `src/mocks/notifications.ts` — label sumber seragam, data mock.

Komponen Batch 1 dipakai ulang: `FlatRow`, `Chip` (dropdown), `Keypad`, `BottomSheet`/`SheetOption`. Tidak ada komponen bersama baru.

## Perilaku yang diimplementasikan

- **T-1 (QR tidak hilang):** QR yang dibuat disimpan di memori sesi. Keluar lewat header, Back sistem, atau Tutup tidak membatalkan QR dan memunculkan banner "QR Rp… masih aktif · Ada di Beranda" (ketuk untuk membuka). QR tetap bisa dibuka dari baris Beranda, bagian Menunggu di Riwayat, dan banner.
- **Dua tingkat pemulihan:**
  - *Tanpa backend (jalur utama sekarang):* QR dari memori sesi. QR tanpa data lokal (mis. dibuat di perangkat lain) ditampilkan sebagai kartu status + Cek Pembayaran + Batalkan QR (dengan dialog). Sisa waktu hanya tampil bila `validityPeriod` ada.
  - *Dengan backend:* `PaymentQrScreen` memakai `value.qrString`/`value.validityPeriod` dari `GET /payments/{id}` **hanya bila field itu ada** (`entry?.qrString ?? value.qrString`). Tidak ada field lain yang dikarang. Field ditandai opsional di tipe `PaymentDetail`.
- **T-8 (Back konsisten):** header dan Back sistem sama-sama kembali ke layar asal. Nominal dan catatan yang belum dibuatkan QR disimpan sebagai draf sesi dan muncul lagi saat Terima Pembayaran dibuka.
- **Formulir Terima Pembayaran:** outlet berupa baris datar ("Ganti"), nominal 40 px di tengah, `Keypad` Batch 1 selebar layar, catatan lewat baris "Tambah catatan", tombol Buat QR.
- **Layar QR:** kartu seperti aplikasi sekarang, QR lebih besar, nominal besar, bilah sisa waktu, Cek Pembayaran, Batalkan QR (dialog), Tutup. Kedaluwarsa/Dibatalkan: "Buat QR baru" dengan nominal dan outlet sama. Dalam pemeriksaan: penjelasan + Lihat detail. Berhasil: layar terpisah (centang, nominal, outlet, jam) dengan Selesai, Lihat Detail, Terima pembayaran lagi.
- **T-14 (Riwayat):**
  - Chip lime Outlet · Status · Periode · Sumber yang membuka sheet; "N filter aktif · Reset".
  - Bagian "Menunggu pembayaran" disematkan di atas daftar (maks 3 + "Lihat semua yang menunggu") tanpa mengganti filter Status.
  - Pengelompokan Hari ini / Kemarin / tanggal.
  - Baris: sumber, jam WIB, outlet, nominal, status titik + teks.
  - Ketuk baris menunggu → layar QR.
  - Daftar dimuat ulang saat kembali dari layar QR/detail.
- **Detail transaksi:** nominal + status di atas, lalu outlet, waktu, sumber, baru referensi/MDR/settlement. Penjelasan untuk Kedaluwarsa/Dibatalkan/Dalam pemeriksaan. PENDING diarahkan ke layar QR.
- **Label sumber:** "QRIS Dinamis"/"QR Dinamis" → "Terima Pembayaran" di `sourceLabel`, Beranda, dan teks mock.

## Deviasi dari md dan alasannya

- **Tidak ada layar "daftar QR aktif" terpisah.** Prompt menyebut "daftar QR aktif", tetapi keputusan akhir md adalah Arah A (bukan B): daftar QR menunggu = bagian "Menunggu pembayaran" di Riwayat, dan satu QR dibuka langsung dari Beranda.
- Banner "masih aktif" memakai komponen banner dalam-aplikasi yang sudah ada (muncul di atas, bukan toast bawah) agar tidak tertutup tombol QRIS. Tombol "Buka" md diwujudkan sebagai ketuk pada banner.
- Baris Beranda "QR menunggu" hanya menghitung QR dari memori sesi perangkat ini. QR perangkat lain terlihat di Riwayat.
- Reset tidak mengubah filter Outlet, karena Outlet memakai pilihan yang sama dengan Beranda.
- Chip Riwayat membungkus ke baris kedua (`flexWrap`), bukan scroll horizontal. Alasan: pada uji emulator chip dropdown di `ScrollView` horizontal terpotong sekitar 8 px, dan pembungkusan lebih aman di huruf 1,5×.
- Beranda "Transaksi terakhir" (`PaymentRow`) hanya diubah label sumbernya. Sisanya milik Part 1.
- Warna status memakai token tema (warning `#8A5A00`, success `#0C7A52`, danger `#9E2A20`), bukan hex di template-ui (`#B26B00`/`#B3261E`), sesuai aturan "tanpa warna turunan baru".
- **Pembayar** tidak ditampilkan di baris/detail: tipe `PaymentDetail` di repo tidak memuat `payer` untuk `GET /payments`, dan saya tidak mengarang field.
- Hanya satu "Terima pembayaran lagi" tanpa mengatur outlet/nominal terakhir; "Buat QR baru" untuk Kedaluwarsa/Dibatalkan sudah memakai nominal dan outlet yang sama.

## Data mock untuk uji (bukan data nyata)

- Tiga pembayaran "dari perangkat lain" ditambahkan ke `src/mocks/payments.ts`: PENDING Rp60.000 (Kemang), Dalam pemeriksaan Rp35.000, Dibatalkan Rp28.000. Efek samping di mock: outlet Kemang dianggap punya pembayaran menunggu selama sekitar 11 menit sejak aplikasi dimuat.
- Flag mock `EXPO_PUBLIC_MOCK_QR_IN_DETAIL=true` membuat detail PENDING mengembalikan `qrString` + `validityPeriod`, untuk menguji jalur dengan-backend. Default mati (meniru kontrak sekarang).

## Ketergantungan backend dan keputusan PM

- **Backend:** `qrString` + `validityPeriod` di `GET /payments/{id}` untuk PENDING. Tanpa itu, QR dari perangkat lain/setelah aplikasi dimuat ulang tidak bisa ditampilkan lagi (hanya Cek/Batalkan). Kode sudah siap di balik pengecekan field.
- **Backend:** `payer` pada daftar/detail pembayaran bila baris ingin menampilkan pembayar.
- **PM (🆕 di md):** baris QR menunggu di Beranda, "Buat QR baru" nominal sama, draf nominal per sesi, penggantian label sumber (sudah diterapkan, mudah dibalikkan lewat `sourceLabel`).
- Sheet filter Outlet memakai `selectedOutletId` bersama dengan Beranda (perubahan di Riwayat juga mengubah Beranda). Perlu konfirmasi apakah itu diinginkan.

## Verifikasi

`npm run typecheck`: lolos, tanpa keluaran error.
`npm run lint`: lolos, tanpa temuan (hanya baris `env: load .env`).

### Diuji di emulator (Android Pixel_4_API_35, Expo Go, mock port 8090, akun OWNER)
- Beranda → Terima Pembayaran: formulir baru (baris outlet, nominal tengah, keypad, tombol Buat QR nonaktif sampai outlet + nominal valid).
- T-8: ketik Rp15.000 → Back header → buka lagi: nominal masih ada.
- Buat QR (Kemang, Rp15.000): layar QR dengan hitung mundur dan bilah waktu.
- T-1: Tutup → Beranda menampilkan banner "QR Rp15.000 masih aktif" dan baris "1 QR menunggu pembayaran · sisa …" yang hitung mundurnya berjalan. Ketuk Buka → QR yang sama tampil dengan sisa waktu.
- Riwayat (deep link dan lewat Beranda "Lihat semua"): bagian Menunggu dengan 2 QR, baris dengan jam WIB/outlet/status, pengelompokan "Hari ini"/"Kemarin", sheet Status, filter "Dalam pemeriksaan" + "1 filter aktif · Reset", chip membungkus setelah perbaikan.
- QR tanpa data lokal (Rp60.000 "perangkat lain", mode default): kartu status + pesan "Kode QR tidak tersedia…" + Cek/Batalkan. Dialog Batalkan → "Dibatalkan" + "Buat QR baru". Kembali ke Riwayat: item hilang dari bagian Menunggu.
- Detail "Dalam pemeriksaan": penjelasan dan urutan field baru.
- Layar "Pembayaran berhasil" setelah Simulasikan Pembayaran (centang, nominal, outlet, jam, tombol).
- Jalur dengan-backend (Metro dengan `EXPO_PUBLIC_MOCK_QR_IN_DETAIL=true`): QR Rp60.000 dari "perangkat lain" tampil lengkap dengan QR dan sisa waktu 8:02.

### Hanya dicek lewat kode (belum dilihat di perangkat)
- Layar Kedaluwarsa (mock tidak bisa dipercepat 15 menit) dan tombol "Cek sekali lagi".
- Tombol "Buat QR baru" dengan nominal terisi dari layar QR dan dari detail Kedaluwarsa/Dibatalkan; "Terima pembayaran lagi" pada layar berhasil (hanya sampai layar berhasil).
- Tab Nominal di Mode Kasir (`ManualQris embedded`, kini memakai `Keypad`): jalur kode yang sama tetapi tidak dibuka di emulator.
- Sheet Outlet/Periode/Sumber di Riwayat dan paginasi "Muat Lebih Banyak".
- Banner saat keluar lewat Back sistem (yang dicoba: tombol Tutup).
- Pesan galat jaringan, kasus tanpa outlet aktif, akun ditangguhkan.

### Tidak diuji
- **Font 1,5×** — tidak dicoba lagi karena emulator sebelumnya macet (System UI) setelah skala font diubah pada Batch 1.
- **Peran CASHIER** (di luar lingkup Part 2, tetapi komponen QR dipakai juga di Mode Kasir).
- Backend asli, iOS, perangkat fisik, gestur Back iOS.

## Catatan proses
- Emulator sempat menampilkan "System UI isn't responding"; saya memilih "Close app" (hanya memulai ulang System UI emulator). Bundel lama Expo Go juga sempat tampil sampai Expo Go dihentikan paksa dan dimuat ulang.
- Saat membersihkan port 8090 saya sempat menghentikan proses `adb` server (PID dikira Metro). Server adb menyala lagi otomatis dan `adb reverse` saya pasang ulang. Tidak ada efek pada repo.
- `src/components/home/settlement-groups.tsx` dan `docs/ux-redesign/part-7b…`, `part-8…` tampak berubah di working tree dan **bukan** hasil pekerjaan saya; tidak saya ubah.
- Server Metro (port 8090) yang saya jalankan sudah dihentikan.
