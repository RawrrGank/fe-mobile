# wondr Merchant Mobile

Satu aplikasi untuk merchant: daftar, terima pembayaran QRIS, pantau uang masuk dan pencairan, serta kelola kasir dan stok.

> **Status: prototipe.** Dikembangkan sebagai capstone bootcamp untuk mengeksplorasi fitur POS yang tertanam di aplikasi merchant. Aplikasi ini berdiri sendiri, **tidak terhubung** ke wondr Merchant atau wondr by BNI yang sudah berjalan, dan tidak memproses uang sungguhan.

| | |
| --- | --- |
| Versi | 0.1.13 |
| Platform utama | Android (APK internal) |
| Mode | Demo (data mock) dan staging (API backend) |
| Stack | Expo SDK 58, React Native, TypeScript |

## Masalah yang diselesaikan

Merchant kecil dan menengah sering memakai alat terpisah untuk menerima pembayaran, mencatat penjualan, dan menghitung stok. Akibatnya:

- pemilik sulit tahu berapa uang yang sudah masuk dan kapan cair;
- catatan penjualan dan stok tidak cocok;
- usaha dengan lebih dari satu cabang tidak bisa dibandingkan;
- kasir butuh akses jualan tanpa bisa melihat keuangan pemilik.

**Proposisi nilai:** pembayaran QRIS dan POS ada di satu aplikasi, dengan akses yang dipisah per peran dan data yang dipisah per outlet.

## Pengguna

| Persona | Kebutuhan utama | Akses |
| --- | --- | --- |
| **Calon merchant** | Mendaftar tanpa datang ke cabang dan tahu status pengajuannya | Registrasi, onboarding, status |
| **Pemilik (OWNER)** | Memantau uang masuk, mengelola outlet, katalog, dan kasir | Seluruh fitur merchant; POS setelah diaktifkan |
| **Kasir (CASHIER)** | Menyelesaikan transaksi dengan cepat | Mode Kasir di satu outlet |

## Alur utama

1. **Bergabung:** cek rekening dan nomor HP → buat akun → OTP email → isi data dan berkas KYC/KYB → pantau status → revisi bila diminta.
2. **Terima pembayaran:** pilih outlet → tampilkan QRIS statis, buat QR bernominal, atau pindai QR pelanggan → status lunas → notifikasi.
3. **Berjualan:** aktifkan POS → isi katalog dan stok → buat akun kasir → checkout tunai atau QRIS → struk → laporan.

## Fitur

### Akun dan onboarding
- Login terpisah untuk Pemilik dan Kasir, lupa password dengan OTP email, dan ubah password.
- Onboarding bertahap dengan draft tersimpan, pemilihan lokasi di peta, unggah berkas, timeline status, revisi, dan pengajuan ulang.

### Pembayaran dan keuangan
- QRIS statis per outlet, QRIS dinamis bernominal, dan pindai QR pelanggan (CPM).
- Beranda dengan grafik 7 hari, riwayat transaksi, dan settlement termasuk alasan bila gagal.
- Laporan uang masuk dan penjualan, dengan rekap PDF/CSV.
- Notifikasi pembayaran (banner, suara, push Android) dan sembunyikan saldo.

### Outlet
- Tambah, ubah, ganti rekening pencairan, dan nonaktifkan outlet, dengan konfirmasi OTP email.

### POS dan Mode Kasir
- Kategori, produk, foto, paket produk, stok per outlet, dan salin katalog antar-outlet.
- Akun kasir, keranjang, checkout tunai/QRIS, catatan pesanan, struk, dan refund.

## Kesiapan rilis

Fitur di atas tersedia di aplikasi. Sebagian belum terbukti dengan backend sungguhan:

| Area | Kondisi |
| --- | --- |
| Demo | Semua alur memakai data di memori yang hilang saat aplikasi dimuat ulang. QR tidak bisa dibayar. |
| Paket produk dan catatan per produk | Di mode real butuh migrasi backend dan feature flag. |
| Stok per outlet | Menunggu uji staging. |
| CPM | Butuh penyedia QRIS CPM yang dikonfigurasi di backend. |
| Push Android | Butuh Firebase dan verifikasi di APK staging. |
| QR bernominal untuk Kasir | Hanya di demo; kontrak API real membatasinya ke Pemilik. |
| iOS | Belum didistribusikan. |

Daftar lengkap: [gap backend dan keputusan PM](docs/backend-gaps.md).

## Di luar cakupan

- Backoffice verifikator dan aplikasi pembeli.
- Integrasi produksi e-KYC, Dukcapil/OSS, switching QRIS, dan settlement dana sungguhan.
- Varian produk, promo, mode offline, printer thermal, dan kas per shift.
- Refund sebagian, transfer stok antaroutlet, dan peran manajer outlet.

## Ukuran keberhasilan (usulan)

PRD belum menetapkan metrik produk. Berikut usulan yang perlu divalidasi; instrumentasinya sudah ada di aplikasi tetapi [menunggu endpoint backend](docs/product-analytics-handoff.md).

| Tujuan | Metrik |
| --- | --- |
| Aktivasi | Persentase pendaftar yang sampai mengirim pengajuan, dan titik putus per langkah |
| Nilai pertama | Waktu dari merchant disetujui sampai pembayaran pertama |
| Adopsi POS | Persentase merchant aktif yang mengaktifkan POS dan bertransaksi dalam 7 hari |
| Keterlibatan | Merchant dengan transaksi per minggu (**usulan North Star**) |
| Kualitas | Persentase checkout berhasil dan sesi tanpa crash |

## Yang berikutnya

1. Menutup gap kontrak backend dan menjalankan verifikasi staging.
2. Menetapkan teks resmi Syarat & Ketentuan, persetujuan data, dan kontak bantuan.
3. Memvalidasi usulan P1 di [backlog](docs/BACKLOG.md): nominal favorit, cari nomor referensi, produk tersemat, dan salin produk.

## Mencoba aplikasi

**Penguji:** pasang APK dari link/QR yang dibagikan tim. Pembaruan JavaScript terunduh saat aplikasi dibuka; tutup lalu buka lagi untuk menerapkannya. Akun demo ada di [docs/mock-accounts.md](docs/mock-accounts.md).

**Developer:**

```bash
npm install
cp -n .env.example .env   # EXPO_PUBLIC_USE_MOCK=true untuk demo
npx expo start
```

Untuk API real, set `EXPO_PUBLIC_USE_MOCK=false` dan `EXPO_PUBLIC_API_BASE_URL` (berakhiran `/api/v1`), lalu jalankan ulang Metro.

| Perintah | Fungsi |
| --- | --- |
| `npm run android` | Buka di emulator atau perangkat Android |
| `npm run lint` | Lint |
| `npm run typecheck` | Cek tipe |
| `npm test` | Tes |
| `bash scripts/eas-build.sh` | Build APK demo |
| `bash scripts/eas-build.sh staging` | Build APK dengan API real |

### Emulator Android (macOS)

```bash
"$HOME/Library/Android/sdk/emulator/emulator" -list-avds
"$HOME/Library/Android/sdk/emulator/emulator" -avd <nama-avd>
# di terminal lain
npm run android
```

Untuk menghentikan: `"$HOME/Library/Android/sdk/platform-tools/adb" -s emulator-5554 emu kill` (cek ID dengan `adb devices`).

## Dokumentasi

| Dokumen | Isi |
| --- | --- |
| [PRD](<docs/PRD - wondr Merchant.md>) | Kebutuhan dan business constraint |
| [Konteks proyek](docs/project-context.md) | Alur dan arsitektur saat ini |
| [Referensi API](docs/apidog/wondr-merchant-api.md) | Kontrak endpoint |
| [Distribusi testing](docs/eas-testing.md) | APK, OTA, Firebase, dan uji staging |
| [AGENTS.md](AGENTS.md) | Aturan kontribusi untuk developer dan AI agent |
