# Handoff: audit UX mobile wondr Merchant

Dokumen kerja sementara untuk agen yang melanjutkan audit. Hapus setelah laporan dan artefak selesai.

## Pembagian kerja

| Bagian | Pelaksana | Hasil |
| --- | --- | --- |
| Melengkapi laporan | Agen lain | `docs/mobile-ux-audit.md` selesai, kecuali tautan artefak |
| Artefak visual 3 prioritas | Claude Code | Halaman claude.ai, lalu tautannya ditambahkan ke laporan |

Urutan: laporan dulu, artefak sesudahnya. Setelah selesai, agen lain mengisi "Catatan serah terima" di bawah.

## Permintaan awal

- Audit seluruh layar: kejelasan, navigasi, formulir dan feedback, konsistensi visual, aksesibilitas mobile.
- Beri setiap layar satu rating: `Baik`, `Perlu perbaikan`, `Menghambat alur`, atau `Belum terverifikasi`, dengan bukti dan hal yang sudah baik.
- Setiap temuan memuat layar dan kondisinya, dampak ke pengguna, dan rekomendasi konkret. Urutkan menurut dampak pada penyelesaian tugas.
- Laporan memuat inventaris semua layar, hasil uji, temuan lintas layar, tiga prioritas, serta keputusan untuk PM/backend.
- Ide tambahan ditandai opsional, dengan bukti dan manfaat.
- Layar yang hanya diperiksa lewat kode atau screenshot tetap dicantumkan beserta batas verifikasinya.
- Skill yang diminta: `design-critique`, `ui-ux-pro-max`, `canvas`, semuanya di `~/.agents/skills/`.
- Bahasa laporan: Indonesia.

## Batasan

- **Jangan ubah kode aplikasi.** Hanya laporan dan artefak.
- Di repo ada perubahan foto produk yang belum di-commit (`src/app/(main)/pos/products/*`, `src/app/kasir/index.tsx`, `src/components/pos/*`, `docs/backend-gaps.md`, `docs/project-context.md`, `docs/dashboard-analytics-backend-gaps.md`). Itu pekerjaan pihak lain: jangan diubah, di-stash, atau dikembalikan.
- **`.env` mengarah ke backend asli** (`EXPO_PUBLIC_USE_MOCK=false`). Jangan kirim data uji ke sana dan jangan ubah `.env`. Uji dengan mode mock (lihat "Menjalankan ulang uji").
- Jangan commit kecuali diminta pemilik repo.
- Jangan menulis hasil yang tidak diuji sebagai hasil uji.

## Kondisi saat ini

Selesai:

- Uji perangkat untuk sebagian besar alur. Temuan T-1 sampai T-17 ada di [mobile-ux-audit.md](mobile-ux-audit.md).
- `npx expo lint` dan `npx tsc --noEmit` lolos pada 16 Des 2026.

Belum:

1. Inventaris dan rating per layar.
2. Cek kontras warna.
3. Pencocokan dengan PRD (§4.2 dan seterusnya belum dibaca) dan `docs/apidog/`.
4. Pencarian panduan di `ui-ux-pro-max` (belum dijalankan).
5. Artefak visual dan tautan dua arah.

## Tugas agen lain

### 1. Inventaris layar

Rute di `src/app/`. Kolom "Uji" mencatat yang sudah dilakukan; rating belum diisi.

| Rute | Peran | Jalur masuk | Uji 16 Des |
| --- | --- | --- | --- |
| `/` (splash) | Semua | Buka aplikasi | Terlewati otomatis, tidak dinilai |
| `/login` | Semua | Splash | Perangkat: validasi, password salah, POS nonaktif, keyboard, huruf 1,5× |
| `/forgot-password` | Pemilik | Login | Perangkat: langkah email saja; OTP belum |
| `/change-password` | Keduanya | Akun/Profil; wajib untuk kasir baru | Perangkat: galat dan alur wajib sampai berhasil |
| `/payment-voice` | Keduanya | Akun/Profil | Perangkat: tampilan dan tes banner; suara belum |
| `/register/account` | Calon merchant | Login → Daftar | Perangkat: rekening tidak ditemukan, berhasil |
| `/register/phone-mismatch` | Calon merchant | Nomor HP berbeda | Perangkat: tampilan |
| `/register/phone-ktp` | Calon merchant | Phone mismatch | Perangkat: tampilan; kamera belum |
| `/register/phone-liveness` | Calon merchant | Foto KTP | Kode saja |
| `/register/email` | Calon merchant | Langkah 2 | Perangkat: berhasil |
| `/register/otp` | Calon merchant | Langkah 3 | Perangkat: berhasil; kode salah dan kirim ulang belum |
| `/register/password` | Calon merchant | Langkah 4 | Perangkat: berhasil, kirim ulang gagal (T-3) |
| `/onboarding/submission-type` | Calon merchant | Langkah 5 | Perangkat: berhasil |
| `/onboarding/business-scale` | Calon merchant | Langkah 6 | Perangkat: berhasil |
| `/onboarding/business-info` | Calon merchant | Langkah 7 | Perangkat: galat, berhasil |
| `/onboarding/category` | Calon merchant | Info usaha | Perangkat: memilih; pencarian dan gagal muat belum |
| `/onboarding/address` | Calon merchant | Langkah 8 | Perangkat: galat, berhasil, mundur (T-4) |
| Peta lokasi (modal di alamat) | Calon merchant | Pilih di peta | Perangkat: izin ditolak; konfirmasi titik belum |
| `/onboarding/photos` | Calon merchant | Langkah 9 | Perangkat: galat, galeri gagal (T-11), kamera/PDF (T-2); unggah berhasil belum |
| `/onboarding/review` | Calon merchant | Langkah 10 | Deep link tanpa data; kirim belum |
| `/onboarding/status` | Calon merchant | Setelah kirim/login | Deep link, hanya terlihat "Memuat status…"; keadaan lain dari kode |
| `/onboarding/revision` | Calon merchant | Status perlu revisi | Deep link tanpa data |
| `/onboarding/application-details` | Calon merchant | Status, mode live | Kode saja |
| `/home` | Pemilik | Login | Perangkat: kedua tab, jadwal settlement, huruf 1,5×; sheet outlet belum |
| `/qris` (statis, nominal, QR aktif) | Pemilik | Home → QRIS | Perangkat: T-1 dan T-8; bayar, batal, kedaluwarsa belum |
| `/transactions`, `/transactions/[id]` | Pemilik | Home | Perangkat: filter status, detail menunggu; detail berhasil belum |
| `/settlements`, `/settlements/[id]` | Pemilik | Home tab Settlement | Perangkat: tampilan |
| `/notifications` | Pemilik | Home | Perangkat: tampilan |
| `/account` | Pemilik | Home | Perangkat: tampilan, konfirmasi keluar |
| `/pos` | Pemilik | Akun/Home | Perangkat: aktivasi, menu, panduan |
| `/pos/products`, `/pos/products/[id]`, `/pos/products/form` | Pemilik | POS | Perangkat: versi sebelum perubahan foto; nilai ulang kode terbaru |
| `/pos/categories` | Pemilik | POS | Perangkat: hapus ditolak, nama ganda |
| `/pos/cashiers`, `/pos/cashiers/[id]` | Pemilik | POS | Perangkat: buat akun, detail; reset dan nonaktif belum |
| `/pos/orders` | Pemilik | POS | Perangkat: tampilan |
| `/pos/reports` | Pemilik | POS | Perangkat: tampilan |
| `/kasir` (Katalog, Nominal, Riwayat) | Kasir, pemilik | Login kasir / Mode Kasir | Perangkat: katalog, keranjang, riwayat; membuat QR dari Nominal belum |
| `/kasir/checkout` | Kasir, pemilik | Keranjang | Perangkat: tunai berhasil, QRIS dibuat; diskon belum |
| `/kasir/order/[id]` | Kasir, pemilik | Checkout/Riwayat | Perangkat: lunas tunai, QR menunggu, sheet refund dibuka; refund, batal, layar penuh belum |
| `/kasir/qris` | Kasir, pemilik | QRIS Statis | Kode saja |
| `/kasir/profile` | Kasir, pemilik | Ikon profil | Perangkat: tampilan |
| Banner pembayaran (global) | Keduanya | Pembayaran masuk | Perangkat: lewat Tes banner |

### 2. Kontras

Hitung rasio dari token di `src/theme/index.ts`. Target WCAG: teks 4,5:1, teks besar dan batas komponen 3:1. Perhatikan `orange` sebagai tautan di `register/account`, `placeholder`, `border`, `borderSoft`, dan `subtle`. Pastikan token itu benar-benar dipakai di layar sebelum menjadi temuan.

### 3. Kandidat dari kode, belum terkonfirmasi

Periksa dulu. Masukkan hanya yang terbukti.

- Peninjauan onboarding mock memakai `router.replace("/onboarding/status")`; live memakai `dismissTo`. Apakah back membuka lagi form yang terkunci?
- Tombol "Kirim pendaftaran" nonaktif sampai dua persetujuan dicentang, tanpa penjelasan. "Syarat & Ketentuan" bukan tautan.
- Pilihan kota pada mode live tidak bisa dicari.
- Gagal memuat kategori tampil sebagai "Kategori tidak ditemukan" tanpa tombol coba lagi.
- Galat kadang memakai dialog, kadang Notice, kadang teks inline.
- Penomoran langkah mode live melompat dari 4 ke 7.
- Nada bahasa campur: "Masukin", "Pastiin", "udah" di samping bahasa formal.
- `/pos/orders` punya empat baris filter sebelum daftar.
- Target kecil: stepper 30 dp, ikon ubah/hapus kategori 34 dp, tautan "Ubah" di tinjau 36 dp dengan nama yang sama semua. Cek juga `hitSlop`.

### 4. PRD dan API

- PRD: `docs/PRD - wondr Merchant.md` (v2.2). Cocokkan HOME-01/QR-09, aturan QRIS, refund, onboarding, dan M10 multi-outlet. M10 masih rencana, jadi bukan bug.
- API: `docs/apidog/wondr-merchant-api.md` besar; cari dengan `grep`. Pertanyaan utama untuk T-1: apakah `GET /payments/{paymentId}` mengembalikan `qrString` dan waktu kedaluwarsa saat PENDING?
- Pembanding lama: [mobile-ux-review.md](mobile-ux-review.md). Jangan salin temuannya tanpa cek ulang.

### 5. Penutup

- Susun ulang laporan: ringkasan, cakupan, inventaris, temuan, pola lintas layar, prioritas, usulan opsional, pertanyaan PM/backend. Hilangkan label DRAF.
- Pertahankan ID T-1 sampai T-17 karena artefak merujuk ke sana. Temuan baru mulai dari T-18.
- Jalankan lagi lint dan type-check, lalu catat hasilnya.

## Bukti screenshot

Folder (di luar repo, hanya ada di Mac ini):

```
/Users/user/.claude/projects/-Users-user-Raph-Files-workspaces-bootcamp--capstone-frontend-react-native-wondr-merchant-mobile/ux-audit-shots/
```

Ukuran 1080×2280 px. Untuk artefak:

| Temuan | File |
| --- | --- |
| T-1 | `qris-active.png`, `trx-pending-detail.png`; pembanding yang sudah benar: `order-qr-reopen.png` |
| T-3 | `reg-409.png` |
| T-4 | `onb-address-filled.png`, `onb-address-lost.png` (data uji berbeda sesi) |
| T-5 | `cash-sheet.png`, `cash-typed.png` |
| T-7 | `kasir-cart-sari.png`, `kasir-logout.png`; pembanding: `logout-confirm.png` |
| T-9 | `cashier-created.png`, `password-dismissed.png` |
| T-11 | `picker.png` |
| T-12 | `forced-kb.png`, `forced-kb3.png` |
| T-17 | `big-home.png` |

Jangan dipakai tanpa dilihat dulu: `00`–`04`, `login`, `tools`, `now`, `tap1`, `home-pos`, `onb-photos-1`, `onb-map-ready`, `qris-now`, `qris-active-after-back`. Sebagian menunjukkan layar yang salah.

## Menjalankan ulang uji (opsional)

```sh
EXPO_PUBLIC_USE_MOCK=true EXPO_PUBLIC_API_BASE_URL= CI=1 npx expo start --port 8090 --no-dev --minify
# cek manifest menunjukkan useMock true sebelum mengisi data apa pun
adb reverse tcp:8090 tcp:8090
adb shell am start -a android.intent.action.VIEW -d "exp://127.0.0.1:8090" host.exp.exponent
```

- AVD: `Pixel_4_API_35`. Akun demo: [mock-accounts.md](mock-accounts.md). POS harus diaktifkan pemilik sebelum kasir bisa login.
- Data mock hilang setiap aplikasi dimuat ulang.
- Kamera dan pemilih file membuat Android menutup aplikasi di AVD ini (RAM 2,4 GB), sehingga unggah foto sampai kirim perlu HP asli atau AVD dengan RAM lebih besar.
- Skrip bantu di folder `tools/` memakai path sementara yang mungkin sudah terhapus; sesuaikan dulu.
- `uiautomator` sering gagal membaca layar dengan hitung mundur; pakai koordinat.
- Hentikan hanya proses yang kamu jalankan sendiri. Kembalikan pengaturan emulator yang kamu ubah.

## Rencana artefak (Claude Code)

Satu halaman, ukuran layar sama untuk "Sekarang" dan "Usulan". "Sekarang" memakai screenshot asli; "Usulan" diberi label rekonstruksi.

1. **QR dinamis bisa dibuka lagi (T-1, T-8).** Urutan: QR aktif → keluar → riwayat "Menunggu pembayaran" → QR yang sama dengan sisa waktu, Cek, dan Batalkan.
2. **Pendaftaran tahan gangguan (T-2, T-3, T-4).** Urutan: isian tersimpan → aplikasi tertutup → "Lanjutkan pendaftaran" → kembali ke langkah terakhir.
3. **Kasir aman (T-5, T-6, T-7).** Uang diterima mulai kosong dengan format ribuan; konfirmasi keluar menyebut isi keranjang; X cukup sekali.

Setiap usulan menjelaskan apa yang berubah dan bagaimana itu membantu pengguna. Artefak menautkan ID temuan, dan laporan menautkan artefak. Skill `canvas` hanya menghasilkan file untuk Cursor, jadi aturan visualnya dipakai tetapi hasilnya diterbitkan sebagai artefak claude.ai. Sebelum menerbitkan, panggil `guide` claude-artifacts (topik `pages` dan `design`).

Jika agen lain mengubah tiga prioritas, artefak mengikuti laporan terbaru.

## Catatan serah terima

- **Tanggal dan agen** — 18 Desember 2026, Codex.
- **Yang selesai** — [Laporan audit](mobile-ux-audit.md) berisi inventaris dan rating per layar/kondisi, bukti perangkat 16 Desember, telaah kode terkini, rasio kontras, hasil pencarian panduan UX, pencocokan PRD/Apidog, serta keputusan PM/backend. T-18 sampai T-25 ditambahkan berdasarkan telaah kode, termasuk perhitungan kontras. Rute M10 dicantumkan karena sudah ada pada kode terkini. Detail pembayaran mendokumentasikan `validityPeriod` yang boleh kosong. `qrString` tidak tercantum pada detail PENDING, sehingga pemulihan QR perlu keputusan kontrak.
- **Tiga prioritas dan T-1 sampai T-17** — Urutan tetap QR dinamis, pemulihan pendaftaran, lalu Kasir. T-8 dicantumkan pada prioritas pertama sesuai rencana artefak. Semua ID dan hasil perangkat dipertahankan. T-1 kini merujuk pada hasil telaah kontrak. T-2, T-3, T-4, T-10, T-13 dan T-14 diberi konteks batas uji atau keadaan kode terbaru. Untuk T-6, laporan menetapkan hasil navigasi yang diharapkan agar implementasi dapat dipilih saat perbaikan. Untuk T-7, konfirmasi difokuskan pada keranjang berisi agar pergantian kasir tetap cepat.
- **Yang belum terverifikasi** — Back Android setelah submit berisi data, unggah sampai pengajuan/revisi selesai, pemulihan akun lengkap, QR pemilik sampai bayar/batal/kedaluwarsa, refund selesai, dan foto produk versi terbaru. Uji perangkat 16 Desember tidak diulang. M10 diinventarisasi dari kode dan audit terpisah. iOS, tablet, TalkBack, audio, FCM, dan backend asli berada di luar bukti sesi ini.
- **Lint dan type-check** — `EXPO_NO_DOTENV=1 EXPO_OFFLINE=1 npx expo lint` dan `npx tsc --noEmit` lulus pada 18 Desember 2026, keduanya kode keluar 0.
- **Untuk tahap artefak** — Gunakan tiga prioritas di laporan dan petakan ke tangkapan layar pada tabel bukti di atas. Tambahkan tautan dua arah setelah artefak terbit.
