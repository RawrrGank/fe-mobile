# Implementasi Batch 3 — Laporan

Branch: `feat/ux-redesign-batch-2`, lanjutan Batch 2 yang belum di-commit. Tidak ada commit atau push. `.env` tidak diubah. Tidak ada perubahan native, library, atau `app.json`, jadi **tidak perlu APK baru**.

Lingkup: Part 3 (Arah C), 4 (Arah B), 6 (Arah B, disederhanakan), 7A (Arah C), 7B (Arah C), 8 (Arah A, layar login tidak diubah), dan 9 (Arah A, 4 slide). File Batch 2 tidak disentuh, kecuali satu baris di `src/mocks/payments.ts` (lihat Part 7B).

Pemeriksaan: `npx tsc --noEmit` lolos. `npx eslint` lolos untuk semua file yang diubah (dijalankan per part, terakhir 21 Des 2026). Uji perangkat memakai emulator Android dan Expo Go dengan `EXPO_PUBLIC_USE_MOCK=true` di port 8090. Backend asli tidak dipakai.

## File per part

**Part 9 · Perkenalan aplikasi**
- Baru: `src/app/(auth)/welcome.tsx`, `src/components/welcome/` (`scenes.tsx`, `welcome-slides.tsx`), `src/lib/welcome-seen.ts`.
- Diubah:
  - `src/app/index.tsx`: setelah splash, buka `/welcome` bila belum pernah dilihat, selain itu `/login`.
  - `src/components/ui/templates/screen.tsx`: prop `totalSteps`.

**Part 8 · Lupa password**
- Baru: `src/components/auth/otp-boxes.tsx`.
- Diubah: `src/app/(auth)/forgot-password.tsx`.
  - Empat langkah: email → kode → password baru → selesai.
  - Tombol Back Android di langkah 2 dan 3 kembali satu langkah.

**Part 7B · Notifikasi**
- `src/app/(main)/notifications.tsx`:
  - Tab Pembayaran | Lainnya dengan jumlah belum dibaca.
  - Notifikasi dikelompokkan per hari WIB.
  - "Tandai semua dibaca" berlaku untuk tab yang sedang dibuka.
  - Ikon gerigi membuka Notifikasi Pembayaran.
- `src/app/payment-voice.tsx` dan `src/components/payment-voice/voice-switch.tsx`: baris datar. Sebutkan nominal dan pilihan outlet bergantung pada Suara. Satu tombol "Coba notifikasi".
- `src/components/ui/organisms/in-app-banner.tsx` dan `src/store/in-app-banner-store.ts`: varian `payment` (kartu lime, nominal sebagai judul, baris `eyebrow`/`extra`).
- `src/services/payment-voice.ts` dan `src/hooks/use-payment-voice-feed.ts`:
  - Pembayaran yang masuk saat banner masih tampil digabung menjadi "dan N pembayaran lain".
  - Untuk Pemilik, ketuk banner membuka detail transaksi (atau Riwayat bila sudah digabung).
- `src/mocks/payments.ts`: satu perubahan, meneruskan `paymentId` ke banner demo.
- `src/components/ui/atoms/icon.tsx`: ikon `settings`.

**Part 7A · Akun**
- Baru: `src/components/account/profile-parts.tsx` (kepala profil, pita abu, bagian menu, baris salin, baris ditangguhkan).
- `src/app/(main)/account.tsx` dan `src/app/kasir/profile.tsx`:
  - Tab Profil | Keamanan.
  - Kode merchant dan MID bisa disalin.
  - Keluar berwarna merah.
- `src/app/change-password.tsx`:
  - Fokus pindah antar-field dengan Enter, keterangan "Cocok ✓".
  - Setelah berhasil, kembali ke beranda dengan banner.
  - Mode wajib memakai judul "Buat password baru" dan tautan Keluar.
- `src/hooks/use-logout.ts`: teks dialog keranjang.
- `src/components/ui/molecules/flat-row.tsx`: prop `danger`.
- `src/components/ui/molecules/text-field.tsx`: prop `inputRef`.

**Part 6 · Penjualan**
- Baru: `src/components/pos/sales/` (`sales-screen.tsx`, `sales-summary.tsx`, `sales-orders.tsx`, `filter-sheet.tsx`, `controls.tsx`).
- `src/app/(main)/pos/reports.tsx` dan `pos/orders.tsx` kini menampilkan satu layar **Penjualan** dengan segmen Ringkasan | Transaksi:
  - Rincian ringkasan bisa dilipat.
  - Bagian "Tunai per kasir" dengan bilah porsi; ketuk satu kasir untuk melihat transaksinya.
  - Bagian Per outlet dan Produk terlaris.
  - Sheet filter (status, metode, kasir) dengan hitungan "Tampilkan N order" yang langsung diperbarui.

**Part 4 · POS admin**
- Baru: `src/components/pos/pos-home.tsx` (Beranda POS Arah B).
- `src/app/(main)/pos/index.tsx`:
  - Layar aktivasi tetap.
  - Setelah aktif, tampil Beranda POS: penjualan POS hari ini, baris Buka Mode Kasir, panduan "Mulai jualan" (hanya saat kategori/produk kosong; tanda centang dari data), "Perlu perhatian", menu Kelola (Produk & Stok, Kategori, Akun Kasir, Penjualan), dan tautan merah Nonaktifkan.
- `src/app/(main)/pos/products/index.tsx`:
  - Satu baris filter (sheet kategori dan status), baris "N produk menipis atau habis" yang bisa memfilter, dan stok ditampilkan sebagai teks.
  - Habis berwarna merah, menipis kuning, produk nonaktif bertuliskan "Nonaktif".
- `src/app/(main)/pos/products/[id].tsx`: parameter `stock=in` langsung membuka sheet Stok masuk (dipakai tombol "+ Stok").
- `src/app/(main)/pos/products/form.tsx`: dialog "Buang perubahan?" lewat `usePreventRemove` (T-13).
- `src/app/(main)/pos/categories.tsx`: baris datar (nama, jumlah produk, chevron). Ketuk untuk mengubah nama; Hapus kategori ada di dalam sheet.
- `src/app/(main)/pos/cashiers/index.tsx`: baris datar (nama, username · outlet, login terakhir, atau "Belum pernah login" berwarna kuning). Status berupa teks netral.
- `src/components/ui/organisms/sheet.tsx`: prop `dismissable`.
- `src/components/pos/password-reveal.tsx`: tidak bisa ditutup dengan ketuk di luar atau Back. Tombolnya "Sudah dicatat" (T-9).

**Part 3 · Settlement dan outlet**
- Baru: `src/components/settlements/settlement-timeline.tsx`.
- `src/app/(main)/settlements/index.tsx`:
  - Ringkasan "Sudah cair hari ini" dan "Berikutnya HH.00 WIB".
  - Baris settlement gagal di atas.
  - Linimasa 5 jadwal dengan pilihan Hari ini | Kemarin; jadwal berikutnya menampilkan dana menunggu per outlet.
- `src/app/(main)/settlements/[id].tsx`:
  - Dana bersih ditampilkan besar, dengan rumus kotor − MDR = bersih.
  - Rekening, periode dalam satu baris, dan pembayaran sebagai baris yang bisa diketuk.
  - Bila gagal: alasan dalam bahasa awam, Ganti rekening outlet, Hubungi Merchant Care. Bila rekening outlet sudah aktif lagi, ditampilkan "Rekening sudah bisa dipakai".
- `src/app/(main)/outlets/index.tsx`: baris datar. Status Nonaktif berwarna netral. Tambah outlet ditulis "(n/10)".
- `src/app/(main)/outlets/[id].tsx`:
  - Rekening (Ganti) dan QRIS (Lihat) di atas; data outlet (Ubah) dengan lokasi ditulis "Tersimpan di peta", bukan angka.
  - Daftar kasir.
  - Riwayat perubahan berupa kalimat ("Rekening diganti ••8812 → ••9074").
  - Nonaktifkan/Aktifkan sebagai tautan paling bawah.
- `src/app/(main)/outlets/form.tsx`:
  - Bagian "Yang akan berubah" sebelum OTP.
  - Pemblokiran awal untuk penonaktifan (satu-satunya outlet aktif, atau masih ada QR menunggu).
  - Tombol "Kirim kode ke r•••@domain".
  - Setelah OTP, layar "Perubahan diterapkan" menggantikan Alert.
- `src/components/outlets/outlet-otp.tsx`: ringkasan perubahan di atas. Kirim ulang dan Batal berupa tautan.

**Dokumentasi:** `docs/project-context.md` (alur di atas).

## Hasil uji di emulator (mock)

Lolos (dilihat di layar):
- Part 8:
  - OTP salah: kembali ke langkah 2 dengan pesan galat dan kotak merah.
  - OTP benar: berakhir di layar Masuk.
- Part 7B:
  - Notifikasi membuka tab Lainnya dengan grup hari; tab Pembayaran tampil.
  - Sebutkan nominal dan Outlet nonaktif dengan keterangan "Nyalakan Suara dulu".
  - Coba notifikasi menampilkan banner lime; ketukan kedua menampilkan "dan 1 pembayaran lain".
  - Galat suara tampil, karena emulator tidak punya suara bahasa Indonesia.
- Part 7A:
  - Tab Profil dan Keamanan tampil.
  - Salin kode: muncul pratinjau clipboard Android.
  - Ubah password: Enter berpindah field, "Cocok ✓" muncul, simpan, lalu banner "Password diubah".
- Part 6:
  - Ringkasan, Rincian, Tunai per kasir, dan Per outlet tampil.
  - Ketuk kasir membuka Transaksi dengan chip kasir.
  - Filter "Tampilkan 2 order", lalu Tunai menjadi 1 order.
  - Pita abu sampai tepi layar.
- Part 4:
  - Beranda POS menampilkan Rp82.000, 2 transaksi, terakhir 11.15 WIB, Perlu perhatian · 2, Kelola, dan tautan merah.
  - "+ Stok" membuka sheet Stok masuk.
  - Produk & Stok: baris menipis memfilter 2 produk, lalu Reset.
  - Form produk: Back setelah mengetik menampilkan "Buang perubahan?"; Buang kembali ke daftar.
  - Kategori: baris datar; ketuk membuka sheet Ubah kategori dengan tautan Hapus kategori.
  - Akun Kasir: baris datar dengan login terakhir dan status.
- Part 3:
  - Linimasa Hari ini (08.00 cair, 11.00 berikutnya, sisanya belum berjalan).
  - Kemarin: baris gagal di atas dan jadwal "Gagal cair".
  - Detail berhasil; detail gagal dengan "Rekening sudah bisa dipakai".
  - Daftar dan detail outlet.
  - Ganti rekening: OTP 123456, lalu "Perubahan diterapkan", lalu riwayat "Rekening diganti ••8812 → ••9074".
  - Nonaktifkan: bagian "Yang akan berubah" tampil.

Belum diuji di perangkat:
- Part 9 setelah perubahan terakhir. Saat uji ulang, flag "sudah dilihat" sudah tersimpan.
- Layar langkah 4 Part 8, dan Back Android di langkah 2/3.
- Ketuk banner pembayaran → detail transaksi.
- Profil kasir, mode wajib ganti password, dan dialog logout.
- Produk terlaris dan baris QRIS luar kasir di Penjualan.
- Panduan "Mulai jualan" (butuh katalog kosong), dialog Nonaktifkan POS, sheet password kasir "Sudah dicatat", dan avatar produk bulat.
- Pemblokiran penonaktifan outlet (satu-satunya outlet aktif, atau ada QR menunggu), serta Tambah dan Ubah outlet.

## Penyimpangan dari desain

- Welcome: tanpa ketuk sisi kiri/kanan layar untuk pindah slide. Hanya geser, Lanjut, dan Lewati.
- Penjualan memakai pilihan outlet global (`useOutletStore`), jadi pilihan outlet ikut berubah di layar lain.
- Banner "X disalin" muncul bersamaan dengan toast clipboard bawaan Android.
- Filter outlet suara hanya ada di mode demo.
- Settlement: layar memuat 100 baris pertama, lalu menyaringnya per hari WIB di aplikasi.
- Tombol "Kirim kode ke r•••@…" memakai email sesi yang disamarkan di aplikasi. Layar OTP memakai `emailMasked` dari server; di mock keduanya berbeda.
- Beranda tab Settlement (Batch 2) tidak diubah. Linimasa hanya ada di layar Settlement.

## Bergantung pada backend / PM

- Verifikasi OTP lupa password sebagai endpoint terpisah, dan batas kirim ulang kode.
- Filter order untuk pemilik saat di Mode Kasir.
- Ambang stok menipis dan data login terakhir kasir (`lastLoginAt`) untuk "Perlu perhatian". Tidak ada notifikasi push.
- `GET /settlements` dengan filter tanggal (riwayat lebih dari kemarin).
- Apakah `failureReason` sudah berupa teks untuk pengguna.
- Endpoint pengecekan sebelum menonaktifkan outlet. Sementara dipakai `GET /payments?status=PENDING&outletId=`.
- Kontak Merchant Care (masih Alert, sama dengan Akun → Bantuan).
- PM: linimasa sebagai pengganti daftar settlement, total cair per hari, label "Perlu tindakan", dan pemblokiran sebelum OTP.
