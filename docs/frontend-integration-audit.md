# Audit Integrasi Frontend: Home, Onboarding, dan Register

## Pembaruan 15 Desember 2026 — integrasi M9

### Acuan

- Checkout awal ada di `34d4b34`, lima commit di belakang `origin/main` (`21d81ce`). Diff dari HEAD ke tip remote berisi dokumen. Perubahan lokal sudah memuat sebagian Register, Onboarding dan multipart, sehingga implementasi itu diperiksa sebelum melanjutkan.
- PRD v2.1 dan rencana M9 berasal dari `7746207`, sudah di-merge lewat PR #1 (`21d81ce`). Catatan persetujuan di PRD §5 menetapkan settlement lima kali sehari, akun pencairan simulasi, dan cek rekening serta nomor HP. [PRD](<PRD - wondr Merchant.md>) · [Rencana implementasi](IMPLEMENTATION_PLAN.md) · [Handoff](settlement-handoff.md)
- `docs/wondr_merchant_api_full.md` tersedia di riwayat `428c47e` dan dihapus di `34d4b34`, saat ekspor Apidog 15 Desember 2026 menggantikannya. Ekspor tersebut menandai endpoint Register, Login, cek rekening, draft, settlement dan notifikasi sebagai `released`. YAML repo backend yang dirujuk handoff tidak ada di checkout ini. [Kontrak API](apidog/wondr-merchant-api.md)
- PRD menetapkan hasil produk, Apidog menetapkan payload dan otorisasi, dan rencana menetapkan urutan M0–M9. Temuan UX 12 Desember dijadikan bahan regresi. [Konteks proyek](project-context.md) · [Catatan UX](mobile-ux-review.md)

### Pemetaan requirement dan hasil

| Requirement | Layar, service dan kontrak | Status awal → hasil |
| --- | --- | --- |
| AUTH-01/02 dan ONB-13 | Register, Login, `auth` dan `onboarding`; `POST /onboarding/bank-account/check`, `/auth/register`, `/auth/otp/verify`, `/auth/otp/resend` | **Perlu dikerjakan → Sudah sesuai** pada path dan bentuk request. Pemulihan registrasi berangkat dari `ACCOUNT_NOT_VERIFIED`. **Perlu klarifikasi** PM untuk mengesahkan urutan layar mode API, serta backend untuk pengiriman OTP dan kuota. |
| AUTH-03/04/06–11 | Login dan reset, perubahan password, guard OWNER/CASHIER, session store; `/auth/login`, `/auth/cashier/login`, `/auth/refresh`, `/auth/logout(-all)`, `/auth/password/{forgot,reset}`, `PATCH /auth/me/password` | **Sudah sesuai** untuk alur inti. **Perlu dikerjakan → Sudah sesuai** untuk mengakhiri sesi saat token refresh ditolak, guard sebelum merchant aktif dan validasi password. E2E lockout, cabut sesi kasir dan reset email **Menunggu backend**. |
| ONB-01/02/03 dan ONB-12 | Pemilik/rekening, info usaha, alamat, KYC/KYB; `GET/PUT /onboarding/application`, upload/hapus dokumen, referensi kota dan kategori | **Perlu dikerjakan → Sudah sesuai** untuk draft per langkah, pemulihan, validasi yang tercantum, KTP/selfie serta JPG/PNG/PDF. **Perlu klarifikasi** untuk pilihan UX peta, data wilayah tambahan dan field prototipe tanpa mapping. |
| ONB-04/05/06/07/09/11 | Ringkasan, status, revisi; `GET …/summary`, `POST …/submit`, `GET …/documents/{id}/signed-url` | **Perlu dikerjakan → Sudah sesuai** untuk tautan kelengkapan, dua persetujuan, linimasa, pratinjau, pesan rekening dan revisi berdasarkan kontrak. **Perlu klarifikasi** versi teks legal. Tenggat, transisi otomatis dan NIK duplikat diverifikasi backend. |
| ONB-08/10 | e-KYC dan status penolakan | **Sudah sesuai** untuk simulasi e-KYC dan tampilan alasan penolakan. **Menunggu backend** untuk memulai pengajuan baru setelah masa tunggu dan sumber data tanggal buka ulang. |
| HOME-01–03 dan ANL-05 | Home, `home` dan `account`; `GET /merchant`, `/payments`, `/notifications`, `/pos/status`, `/analytics/revenue` | **Sudah sesuai** untuk ringkasan, lima transaksi, grafik dan akses POS. **Perlu dikerjakan → Sudah sesuai** untuk menampilkan nama usaha dan menyembunyikan pemilih outlet di mode API. **Perlu klarifikasi** konsep CTA, kebijakan waktu transaksi lintas hari dan urutan global. |
| STL-04 dan NOTIF-06 mobile | Tab Settlement, riwayat, detail, pembayaran dan pusat notifikasi; `GET /settlements`, `/settlements/upcoming`, `/settlements/{id}`, `/payments/{id}`, `/notifications` | **Perlu dikerjakan → Sudah sesuai** untuk adapter OWNER, paginasi, jadwal WIB, status gagal, transaksi terkait dan tautan notifikasi. Menjalankan pencairan dan memeriksa email **Menunggu backend**. |
| QR-02/03/08/09/10/11, BC-37 | QRIS dan mutasi; `/qris/{static,dynamic}`, `/payments`, operasi cancel/inquiry, dan `/reference/nominal-limits` | **Sudah sesuai** untuk QR, status dan detail. **Perlu dikerjakan → Sudah sesuai** untuk filter status, periode WIB, tautan balik settlement, dan batas nominal dari referensi. |
| NOTIF-01–05 | Pusat notifikasi, status pengajuan, pembayaran, FCM | **Sudah sesuai** untuk pusat notifikasi dan polling status. **Menunggu backend** untuk kontrak token FCM, pengiriman retry dan pengukuran waktu dari callback. |
| FEAT-01–04, PRD-01–07, CSH-01–03, POS-01–17 | POS, Kasir, katalog, stok, akun kasir, order dan laporan; adapter `pos`, `cashiers`, `orders`, `reports` | **Sudah sesuai** pada alur dasar yang sudah tersedia. **Menunggu backend** untuk QR nominal CASHIER, agregat, struk gambar/PDF dan uji staging. **Perlu klarifikasi** aturan stok, username dan laporan. |
| Alur sistem, web, dan simulator | Callback SNAP, backoffice, SIM-01–04, STL-01–03/05, impor CSV, analitik web dan PDF QRIS siap cetak | Berada pada layanan atau aplikasi lain sesuai rencana. Mobile menguji hasilnya melalui layar yang mengonsumsi data. |

Kontrak Register menetapkan password sebelum OTP email, sedangkan prototipe memakai OTP dahulu. Mode API memakai urutan kontrak dan mock mempertahankan urutan prototipe. PRD mensyaratkan titik peta dan API menerima lintang/bujur; input koordinat tersedia dan desain pemilih peta masih terbuka. URL contoh handoff menyebut `/api` untuk lokal tim; deployment yang dikonfigurasi di workspace merespons pada `/api/v1`. Rincian pemilik keputusan ada di [kebutuhan Backend dan PM](backend-gaps.md).

### Verifikasi pengerjaan ini

| Lapisan | Hasil |
| --- | --- |
| Pemeriksaan statis | `npm run lint`, `npm run typecheck`, dan `git diff --check`. |
| Service mock | Register dan Login, OTP demo, galat kelengkapan/persetujuan, pratinjau, revisi, paginasi Settlement, jadwal 12.30 → 14.00 dan setelah 20.00 → 08.00 WIB, filter mutasi, serta tautan notifikasi. POS mencakup aktivasi, pembatasan login kasir, validasi keranjang, buka/cancel QR pending, tunai dan kembalian, struk, refund, serta stok kembali. |
| Adapter API dengan HTTP stub | Memeriksa method, bearer, body, envelope, multipart PDF, URL pratinjau, kode ONB-12, 5 respons ONB-13 dan 429, deadline Retry-After, settlement, batas nominal, filter mutasi, rotasi refresh dan pencabutan sesi. |
| Web mock (Chrome, viewport ponsel) | Login dan validasi, Home, jadwal/riwayat/detail settlement → transaksi, nomor HP berbeda → koreksi, email/OTP/password, onboarding, validasi dokumen, unggah PDF, dua persetujuan, status, revisi, dan persetujuan simulasi → Home. |
| Web mode API dengan intercept HTTP | Cek rekening gagal/terpakai/HP berbeda/tanpa HP dan 429, urutan akun → OTP → login, simpan draft, perbaikan galat rekening, empat upload PDF, ringkasan, pengiriman, linimasa, settlement berhasil/gagal dan tautan notifikasi. |
| Android Expo Go (Pixel 4, API 35) | Validasi Login kosong, login OWNER, Home, settlement, dan jalur Register/OTP sampai Onboarding sebelumnya lulus di mode mock. Pada pengulangan 16 Desember, emulator mengalami System UI ANR. Unggah/revisi penuh belum diverifikasi di perangkat. |
| Backend sungguhan (16 Desember 2026) | **Terverifikasi sebagian.** Login demo dengan `POST /auth/login` menghasilkan OWNER; `GET /auth/me`, `/merchant`, `/settlements/upcoming`, dan `/onboarding/application` terautentikasi memberi 200. Akun memiliki merchant ACTIVE dan pengajuan APPROVED. Login UI web mencapai Home tanpa error JS. E2E Register, upload/perubahan draft KYC/KYB dan keputusan backend belum diuji karena akun tidak berada pada tahap draft; emulator Android mengalami System UI ANR sebelum alur bisa dijalankan. |

---

## Arsip audit 11 Desember 2026

Tanggal audit: 11 Des 2026 · Cakupan: aplikasi mobile Wondr Merchant (Expo SDK 58, React Native 0.88, Expo Router, TypeScript)

Audit ini hanya membaca kode dan menjalankan pengujian. Kode aplikasi, desain, dan alur tidak diubah. Skrip uji sementara disimpan di luar repo.

## 1. Ringkasan audit

### Baseline Git

| Lapisan | Rujukan | Isi |
| --- | --- | --- |
| Sebelum integrasi | `14649f2` "all setup project and slicing" (8 Des 2026) | Slicing UI dengan data dummy di `src/data/dummy.ts` |
| Integrasi fase 2 | `428c47e` "adding mock API integration to Home, Register, Onboarding" (10 Des 2026) | Lapisan service, HTTP client, mock, env, dan perubahan layar |
| Di atas commit | Working tree belum di-commit (14 file diubah, 30 path untracked) | Lanjutan integrasi in-scope serta slicing M2–M7 (QRIS, mutasi, notifikasi, akun, POS, Kasir) |

Asumsi: batas fase integrasi adalah `14649f2..428c47e` ditambah perubahan working tree pada file yang dipakai Home, Onboarding, Register, dan sesi OWNER. File M2–M7 yang untracked berada di luar cakupan. File tersebut hanya disebut jika dipakai oleh ketiga alur ini.

### Sumber acuan

- PRD: `docs/PRD - wondr Merchant.md` (PRD v2, 3 Des 2026). PRD tersedia, sehingga kesesuaian terhadap PRD bisa diperiksa.
- Kontrak API: `docs/apidog/wondr-merchant-api.md` (ekspor OpenAPI Apidog). Kontrak diurai per endpoint dengan `js-yaml`.
- Konvensi repo: `AGENTS.md`, `docs/project-context.md`, `docs/phase-2-mobile-api.md`, `docs/backend-gaps.md`, `docs/IMPLEMENTATION_PLAN.md`, dan `docs/TESTING_STRATEGY.md`.

### Status per alur

| Alur | Kontrak API (method, path, payload, auth) | Kebutuhan PRD | Mode mock | Mode real end-to-end |
| --- | --- | --- | --- | --- |
| Sesi OWNER (login, refresh, logout) | Sesuai | Sebagian. Sesi tidak bertahan setelah aplikasi ditutup, dan kegagalan refresh tidak mengakhiri sesi (AUTH-03). | Berjalan. Mock menerima password apa saja. | Belum terverifikasi (backend belum ada) |
| Home | Sesuai, dengan asumsi urutan default `GET /payments` | Sebagian. Nama usaha tidak tampil (HOME-01). Pemilih outlet dan settlement di luar cakupan PRD. | Berjalan, tetapi data berbeda dari mode real (temuan F7) | Belum terverifikasi |
| Onboarding | Path, method, dan multipart sesuai. Payload belum memenuhi data wajib. | Belum sesuai: urutan langkah dan field ONB-01/03, linimasa ONB-05, penolakan ONB-10 | Berjalan sampai revisi dan reset | Terblokir. Ringkasan backend akan menyatakan data belum lengkap (F1). |
| Register | Adapter sesuai kontrak | Belum sesuai: urutan OTP/password dan aturan password (AUTH-01/02) | Berjalan | Terblokir sengaja oleh layout (F2) |

**Kesimpulan.** Fondasi integrasinya sudah baik: kontrak TypeScript dipakai bersama oleh adapter mock dan real, HTTP client menangani envelope dan error, refresh token berjalan sekali untuk request paralel, dan perhitungan hari WIB sudah benar. Lint dan typecheck lulus. Meski begitu, **Onboarding dan Register belum bisa diselesaikan di mode real**. Mock juga menutupi beberapa masalah integrasi: data wajib onboarding, sesi setelah registrasi, dan status transaksi di Home.

## 2. Inventaris file

Kode status: **A** ditambahkan di `428c47e`, **M** diubah di `428c47e`, **W** diubah di working tree, **U** untracked. Alur: H = Home, O = Onboarding, R = Register, S = sesi OWNER.

### Konfigurasi dan dokumentasi

| Path | Status | Peran | Alur | Hasil review |
| --- | --- | --- | --- | --- |
| `.env.example` | A | Template `EXPO_PUBLIC_USE_MOCK` dan `EXPO_PUBLIC_API_BASE_URL` | Semua | Cukup jelas. `.env` sudah di-ignore. |
| `app.config.js` | A | Memetakan env ke `extra.useMock` dan `extra.apiBaseUrl` | Semua | Mode mock aktif kecuali env persis `"false"` (F4) |
| `app.json` | M, W | Plugin `expo-sharing` dan `supportsTablet: true` | Di luar cakupan (M2/M6) | Tidak memengaruhi ketiga alur |
| `tsconfig.json`, `eslint.config.js` | M, A | Alias `@/*`, mengecualikan `example` | Semua | Sesuai. Mock dan real ikut typecheck karena `include: **/*.ts(x)`. |
| `docs/phase-2-mobile-api.md`, `docs/backend-gaps.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/TESTING_STRATEGY.md`, `docs/project-context.md` | A, W, U | Catatan integrasi dan gap | Semua | Gap utama sudah dicatat dengan jujur. Lihat F17 untuk satu klaim yang perlu dikoreksi. |
| `docs/wondr merchant prototipe.html` | A, W | Prototipe acuan desain | R | Diubah di working tree (OTP WhatsApp → email). Ini mengubah dokumen acuan, bukan kode (F18). |

### Service, HTTP, dan tipe

| Path | Status | Peran | Alur | Hasil review |
| --- | --- | --- | --- | --- |
| `src/services/http.ts` | A | `http()`/`data()`, `ApiError`, flag `useMock` | Semua | Envelope, 204, `details`, dan `requestId` ditangani. Belum ada timeout dan `Retry-After` (F11). |
| `src/services/auth.ts` | A, W | Kontrak `AuthService` dan adapter real | S, R | Path dan payload sesuai. Tipe `Me` tidak memuat `isVerified` (F5). |
| `src/services/home.ts` | A | Agregasi `/payments`, `/notifications`, `/pos/status` | H | Benar, dengan catatan urutan dan banyaknya request (F8) |
| `src/services/onboarding.ts` | A | Aplikasi, dokumen, ringkasan, submit, referensi | O | Path dan multipart sesuai. Tipe `Draft` mengikuti kontrak. |
| `src/services/upload.ts` | A, W | Validasi MIME dan ukuran berkas | O (+ produk POS di W) | Sesuai ONB-03 (JPG/PNG/PDF ≤ 5 MB) |
| `src/services/account.ts` | U | `revenue()` untuk grafik Home | H | Berbeda pola dari service lain: `withSession` di dalam service (F15) |
| `src/types.ts` | M | Tipe UI: `Payment`, `Address`, `BusinessInfo`, dan lainnya | H, O | `ApplicationStatus` lokal (4 nilai) menduplikasi status API (6 nilai) (F19) |

### Mock

| Path | Status | Peran | Alur | Hasil review |
| --- | --- | --- | --- | --- |
| `src/mocks/auth.ts` | A, W | `mockAuth: AuthService` | S, R | Validasi meniru kontrak. Login menerima password apa saja dan tidak mengembalikan `merchantId`. |
| `src/mocks/home.ts` | A, W | `mockHome: HomeService` | H | Sekarang bergantung pada mock POS, notifikasi, dan pembayaran (U). Mengembalikan transaksi EXPIRED (F7). |
| `src/mocks/onboarding.ts` | A | `mockOnboarding`, simulasi keputusan | O | Ringkasan hanya memeriksa 2 foto usaha, dan KTP/selfie sudah terisi VALID (F1) |
| `src/mocks/fixtures.ts` | R (dari `src/data/dummy.ts`), W | Data demo | H, O, R | Diimpor langsung oleh 9 layar (F16) |
| `src/mocks/session.ts`, `payments.ts`, `notifications.ts`, `pos.ts` | U | State demo bersama | H (via `mockHome`), S (via `mockAuth`) | Di luar cakupan, tetapi kini menjadi dependensi mock Home dan Auth (F20) |

### Store, hook, dan lib

| Path | Status | Peran | Alur | Hasil review |
| --- | --- | --- | --- | --- |
| `src/store/session-store.ts` | M, W | Sesi in-memory, `withSession` dengan refresh | S, H, O | Refresh tunggal untuk request paralel sudah benar. Kegagalan refresh tidak mengakhiri sesi (F3). |
| `src/store/onboarding-store.ts` | M | Isian Register dan Onboarding | R, O | `reset()` juga me-reset mock. Draft belum dipulihkan dari backend (TODO(BE)). |
| `src/lib/format.ts` | M | `wibDay`, format tanggal dan waktu | H, O | `wibDay` benar. `timeHM` dan `dateLong` memakai zona perangkat, sementara labelnya "WIB" (F9). |
| `src/lib/validation.ts` | — (dari `14649f2`) | Aturan form | R, O | Aturan password berbeda dari PRD (F10). `accountSchema` tidak terpakai (F19). |
| `src/lib/errors.ts` | U | `errorMessage`, `fieldErrors` | H | `fieldErrors` belum dipakai di Register (F11) |
| `src/store/pos-store.ts`, `src/components/home/revenue-chart.tsx` | U | Status POS dan grafik 7 hari di Home | H | Di luar fase 2, tetapi sudah terpasang di Home |
| `src/hooks/use-countdown.ts`, `use-step-nav.ts` | — | Hitung mundur OTP dan navigasi langkah | R, O | Sesuai |

### Route dan komponen

| Path | Status | Peran | Alur | Hasil review |
| --- | --- | --- | --- | --- |
| `src/app/(auth)/login.tsx` | M, W | Login Pemilik dan Kasir | S | Penahan submit ganda ada. Routing bergantung pada `merchantId` (F5). |
| `src/app/(main)/_layout.tsx`, `src/app/_layout.tsx` | W | Guard OWNER/CASHIER, registrasi stack | S, H | Sesuai |
| `src/app/index.tsx` | — | Splash | S | `TODO(integrasi)`: sesi tersimpan belum diperiksa (F3) |
| `src/app/(main)/home.tsx` | M, W | Beranda | H | Lihat F7, F9, dan F15 |
| `src/components/home/payment-row.tsx`, `settlement-groups.tsx` | M, — | Baris transaksi dan settlement | H | Judul baris dibedakan per mode |
| `src/app/register/_layout.tsx` | M | Mengunci Register di mode real | R | Disengaja (F2) |
| `src/app/register/account.tsx`, `email.tsx`, `otp.tsx`, `password.tsx` | M (+ W untuk `otp.tsx`) | Langkah 1–4 | R | Hanya berjalan di mode mock (F2, F10, F11) |
| `src/app/register/phone-mismatch.tsx`, `phone-ktp.tsx`, `phone-liveness.tsx` | M | Jalur HP tidak cocok, OCR KTP, dan liveness | R | Hanya mock karena belum ada kontraknya. Perubahan di commit kecil (2–4 baris). |
| `src/app/onboarding/_layout.tsx` | M | Guard sesi (hanya real) | O | Mock tidak memeriksa sesi (F2) |
| `src/app/onboarding/business-info.tsx`, `category.tsx`, `address.tsx` | M | Langkah 7–8 dan data referensi | O | Load tanpa retry (F11). Wilayah selain kota memakai fixture. |
| `src/app/onboarding/review.tsx` | M | Simpan, unggah, ringkasan, submit | O | Penahan submit ganda dan unggah idempoten ada. Lihat F1, F12, dan F14. |
| `src/app/onboarding/status.tsx`, `revision.tsx` | M | Status dan revisi foto | O | Lihat F6 |
| `src/components/onboarding/photo-card.tsx` | M | Pemilih foto | O | Fallback ukuran palsu (F13) |
| `src/app/onboarding/submission-type.tsx`, `business-scale.tsx`, `photos.tsx` | — | Langkah 5, 6, dan 9 | O | Belum terhubung ke API. Field ini belum punya mapping kontrak (F1). |

**File tanpa pemakaian (dengan bukti grep):** `accountSchema` dan `AccountForm` (`src/lib/validation.ts:19-23`) serta `KtpForm` (`:30`) tidak dirujuk dari file lain. Direktori `src/data/` kosong setelah file dipindahkan ke `src/mocks/fixtures.ts`. Adapter real `register`, `verifyOtp`, dan `resendOtp` memang dipanggil oleh layar, tetapi tidak pernah tercapai di mode real karena `register/_layout.tsx:13` me-redirect lebih dulu.

**Perubahan di luar cakupan dalam working tree:** route `pos/*`, `kasir/*`, `qris.tsx`, `transactions/*`, `notifications.tsx`, `account.tsx`, `change-password.tsx` beserta service, mock, dan store pendukungnya. Perubahan ini tercampur dengan file in-scope (`home.tsx`, `mocks/auth.ts`, `mocks/home.ts`, dan `session-store.ts`) dalam satu working tree yang belum di-commit (F20).

## 3. Temuan

Temuan diurutkan dari dampak terbesar. **Kritis** berarti alur real tidak bisa selesai. **Tinggi** berarti berisiko pada data, sesi, atau rilis. **Sedang** berarti perilaku tidak sesuai acuan. **Rendah** berarti terkait kerapian atau tata kelola.

### F1 — Kritis · Submit Onboarding real akan selalu tertahan di ringkasan backend

- **Lokasi:** `src/app/onboarding/review.tsx:49-60` (payload `PUT`), `:63` (KTP), `:82-85` (ringkasan). Lihat juga `src/mocks/onboarding.ts:9-12` dan `:41-48`.
- **Acuan:** PRD ONB-01 (pemilik: nama, NIK, alamat; usaha: nama tampil QRIS, kota, alamat, titik peta, omzet; rekening: nomor dan nama pemilik), ONB-03 (KTP, selfie KTP, dan dua foto usaha wajib), ONB-04 (submit ditolak jika ada data wajib kosong). Kontrak: `UpsertApplicationRequest` dan `GET /onboarding/application/summary`.
- **Perilaku yang diharapkan:** data wajib dikirim, ringkasan mengembalikan `complete: true`, lalu submit berjalan.
- **Bukti aktual:**
  - `owner` dan `accountHolderName` hanya terisi jika `o.ktp` ada. `ktp` hanya diisi di jalur HP tidak cocok (OCR). Di jalur utama, nilainya `null`, sehingga nama dan NIK pemilik tidak terkirim.
  - `displayNameQris`, `location`, `monthlyTurnover`, `owner.address`, `npwp`, dan `nib` tidak pernah dikirim.
  - `SELFIE_KTP` tidak pernah diunggah. `KTP` hanya diunggah dari jalur OCR.
  - Mock ringkasan hanya memeriksa `STORE_FRONT` dan `PRODUCT_PHOTO`, sementara KTP dan selfie sudah terisi VALID. Smoke test mengonfirmasi ringkasan mock dianggap "lengkap" tanpa data pemilik, rekening, nama QRIS, lokasi, dan omzet.
  - Urutan langkah aplikasi mengikuti prototipe (rekening → email → OTP → password → jenis → skala → info usaha → alamat → foto), bukan urutan ONB-01.
- **Dampak:** tidak ada merchant baru yang bisa mengirim pengajuan ke backend. Masalah ini tidak terlihat di mode demo.

### F2 — Kritis · Register real terkunci, dan alur Register → Onboarding tidak membuat sesi

- **Lokasi:** `src/app/register/_layout.tsx:13`, `account.tsx:29-32`, `otp.tsx:27`, `password.tsx:29-31`, `src/app/onboarding/_layout.tsx:9`, `review.tsx:47-48`, `status.tsx:78-83`.
- **Acuan:** PRD AUTH-01/02 (registrasi, OTP email, akun tanpa OTP tidak bisa login). Kontrak: `POST /auth/register` (password dikirim sebelum OTP), `POST /auth/otp/verify`, `POST /auth/login` (403 `ACCOUNT_NOT_VERIFIED`).
- **Perilaku yang diharapkan:** register → verifikasi OTP → login (atau token dari backend) → onboarding dengan bearer token.
- **Bukti aktual:**
  - Mode real me-redirect semua langkah selain `/register/account`, dan tombol Lanjut hanya menampilkan "Pendaftaran belum tersedia". Ini disengaja dan sudah tercatat sebagai `TODO(BE)`.
  - Di mock, `password.tsx` memanggil `register` setelah OTP, lalu langsung membuka onboarding tanpa `useSession.login`. Mock onboarding tidak memerlukan token (`useMock ? request("") : withSession(request)`).
  - Simulasi "disetujui" memanggil `login()` tanpa token. Smoke test: `withSession` pada sesi ini gagal dengan "Silakan masuk kembali." Di mode real, langkah onboarding pertama setelah registrasi akan gagal dengan cara yang sama.
  - `password.tsx:29` mengisi `name` dengan `DUMMY_ACCOUNT.holderName` dari fixture jika data KTP kosong.
  - Login tidak punya jalan ke verifikasi OTP saat backend membalas 403 `ACCOUNT_NOT_VERIFIED` (`login.tsx:58` hanya menampilkan alert).
- **Dampak:** pengguna baru tidak bisa mendaftar di mode real. Saat Register dibuka nanti, celah sesi dan nama fixture akan langsung muncul.

### F3 — Tinggi · Sesi tidak diakhiri saat refresh gagal, dan tidak bertahan setelah aplikasi ditutup

- **Lokasi:** `src/store/session-store.ts:34-57`, `src/app/(main)/home.tsx:58-59`, `src/app/index.tsx:21`.
- **Acuan:** PRD AUTH-03 (access token 15 menit, refresh token 7 hari). Kontrak: `POST /auth/refresh` membalas 401 `REFRESH_TOKEN_INVALID`.
- **Perilaku yang diharapkan:** jika refresh gagal, sesi dibersihkan dan pengguna diarahkan ke login. Refresh token dipakai untuk memulihkan sesi saat aplikasi dibuka.
- **Bukti aktual:** pada uji HTTP stub, refresh yang membalas 401 meneruskan error, tetapi `user` dan `tokens` lama tetap tersimpan. Home hanya menampilkan alert "Gagal memuat beranda" dan pengguna tetap di layar. Sesi disimpan di memori saja, dan splash selalu membuka `/login`.
- **Dampak:** setelah refresh token kedaluwarsa atau dicabut (misalnya lewat logout-all), pengguna tertahan di layar dengan alert berulang. Setiap kali aplikasi dibuka ulang, pengguna harus login lagi.

### F4 — Tinggi · Mode mock menjadi default diam-diam, dan kode demo ikut terbawa ke build real

- **Lokasi:** `app.config.js:5` (`EXPO_PUBLIC_USE_MOCK !== "false"`), `src/services/http.ts:4`, `src/services/*.ts` (impor statis `@/mocks/*`). Impor fixture atau simulasi di layar: `home.tsx:10-15`, `review.tsx:7`, `status.tsx:7-8`, `address.tsx:6`, `business-info.tsx:7`, `register/account.tsx:6`, `password.tsx:8`, `phone-ktp.tsx:7`, `phone-mismatch.tsx:5`, dan `store/onboarding-store.ts:3`.
- **Acuan:** `docs/IMPLEMENTATION_PLAN.md` §3 menyebut pergantian mode memakai satu konfigurasi.
- **Perilaku yang diharapkan:** build staging dan produksi gagal atau memberi peringatan jika mode tidak ditetapkan dengan jelas. Kode simulasi tidak bisa dijangkau di build real.
- **Bukti aktual:** env yang hilang atau bernilai `False`/`0` akan menyalakan mock, termasuk login yang menerima password apa saja dan tombol "Verifikasi disetujui". Mock dipilih saat runtime, sehingga seluruh modul mock ikut di-bundle.
- **Dampak:** build EAS tanpa env yang benar akan terlihat berfungsi padahal tidak terhubung ke backend. Risiko ini sulit terdeteksi saat QA.

### F5 — Sedang · Routing setelah login bergantung pada asumsi `merchantId` yang tidak tertulis di kontrak

- **Lokasi:** `src/app/(auth)/login.tsx:56`, `src/services/auth.ts:13-24`, `src/mocks/auth.ts:28-32`.
- **Acuan:** kontrak `UserProfile` mewajibkan `isVerified` dan `isActive`. `merchantId` bisa `null` "untuk peran backoffice". Tidak ada pernyataan bahwa `merchantId` bernilai `null` sampai pengajuan APPROVED.
- **Bukti aktual:** `useMock || user.merchantId ? "/home" : "/onboarding/status"`. Di mock, pengguna selalu diarahkan ke Home, sehingga cabang onboarding tidak pernah teruji. Tipe `Me` tidak memuat `isVerified`. `role` dari respons juga tidak diperiksa.
- **Dampak:** jika backend mengisi `merchantId` sejak draft dibuat, OWNER yang belum disetujui akan masuk ke Home dan memanggil endpoint yang menolak akses (403).

### F6 — Sedang · Layar status belum memenuhi ONB-05/06/10, dan mock tidak memakai service

- **Lokasi:** `src/app/onboarding/status.tsx:23` (`if (useMock) return;`), `:33`, `:41-44`, `:66-73`, `:101`.
- **Acuan:** ONB-05 (linimasa, waktu, catatan verifikator), ONB-06 (field yang ditandai dan batas 14 hari), ONB-10 (alasan penolakan, ajukan ulang setelah 30 hari), ONB-04 (nomor pengajuan). Kontrak `Application`: `statusHistory`, `revisionDeadline`, `applicationNumber`, `decidedAt`.
- **Bukti aktual:** di mode mock, layar status tidak memanggil `onboarding.get`, dan judulnya selalu "lagi diproses". Mode real tidak menampilkan linimasa, nomor pengajuan, alasan penolakan, maupun tenggat revisi. Revisi yang memuat `revisionFields` berhenti di pesan "Hubungi Merchant Care", sementara kontak Merchant Care masih `TODO(konten)`. Status DRAFT membuka kembali langkah 5 tanpa memulihkan draft.
- **Dampak:** pengguna yang ditolak atau diminta merevisi field tidak bisa berbuat apa pun di aplikasi. Bagian ini sudah tercatat di roadmap M1.

### F7 — Sedang · Data Home di mode mock berbeda dari mode real, dan sebagian tidak sesuai PRD

- **Lokasi:** `src/mocks/payments.ts:38-50` (memakai `buildPayments` dari `fixtures.ts:72`), `src/app/(main)/home.tsx:75-77`, `:112`, `:171`, `:214-215`.
- **Acuan:** HOME-01 (nama usaha dan 5 pembayaran terakhir), BC-40 (beranda hanya menghitung SUCCESS), dan ruang lingkup PRD (multi-outlet dan settlement dana sungguhan di luar cakupan).
- **Bukti aktual:**
  - Smoke test: mock Home mengembalikan status `SUCCESS` dan `EXPIRED`, sehingga "Transaksi terakhir" di mode demo bisa menampilkan transaksi kedaluwarsa. Mode real hanya meminta `status=SUCCESS`.
  - Di mock, "hari ini" dihitung dengan zona perangkat (`toDateString()`). Di mode real, perhitungannya memakai WIB.
  - Mock mengisi outlet dan payer, sedangkan mode real selalu mengirim `outlets: []` dan `payer: null`.
  - Sapaan memakai nama depan pemilik (`firstName(user?.fullName)`), bukan nama usaha.
- **Dampak:** demo memperlihatkan perilaku yang tidak akan terjadi di mode real. Kriteria HOME-01 tentang nama usaha belum terpenuhi.

### F8 — Sedang · Ringkasan hari ini dan transaksi terakhir bergantung pada perilaku backend yang belum dipastikan

- **Lokasi:** `src/services/home.ts:24-33`, `:39-40`.
- **Acuan:** kontrak `GET /payments` tidak menyediakan parameter urutan, dan `size` maksimal 100.
- **Bukti aktual:** uji HTTP stub memastikan tanggal WIB (17.30Z → 2026-12-11), paginasi halaman 2, penyaringan CASH, dan deduplikasi sudah benar. Namun daftar 5 transaksi terakhir mengandalkan urutan default backend. Total hari ini diambil dengan memuat seluruh halaman secara berurutan, satu request per 100 transaksi.
- **Dampak:** merchant ramai butuh banyak request setiap kali Home dibuka atau di-refresh. Jika urutan default backend bukan transaksi terbaru, daftar transaksi terakhir akan salah.

### F9 — Sedang · Waktu ditampilkan dengan zona perangkat tetapi diberi label "WIB"

- **Lokasi:** `src/lib/format.ts:6-17` (`timeHM`, `dateLong` tanpa `timeZone`, `dateTime`), `src/app/onboarding/status.tsx:115`, `src/components/home/payment-row.tsx:27`.
- **Acuan:** `docs/TESTING_STRATEGY.md` mewajibkan pengujian "saat perangkat memakai zona waktu lain".
- **Bukti aktual:** `timeHM` memakai `getHours()`. Pengguna di zona WITA atau WIT akan melihat jam yang bergeser 1–2 jam, padahal labelnya "WIB".
- **Dampak:** jam transaksi dan jam pengajuan keliru bagi merchant di luar zona WIB.

### F10 — Sedang · Aturan password di UI berbeda dari PRD dan kontrak

- **Lokasi:** `src/lib/validation.ts:8-14`, `src/app/register/password.tsx:45`, `:52` (`maxLength={12}`).
- **Acuan:** PRD AUTH-01 dan `RegisterRequest.password` mensyaratkan minimal 8 karakter dengan huruf dan angka, tanpa batas maksimal.
- **Bukti aktual:** UI mewajibkan 8–12 karakter, huruf besar dan kecil, serta karakter spesial (aturan prototipe). Mock memakai aturan kontrak (`mocks/auth.ts:60-64`), sehingga dua aturan berbeda berlaku di satu aplikasi.
- **Dampak:** password valid menurut backend (misalnya lebih dari 12 karakter) ditolak oleh UI, dan aturan ini tidak konsisten dengan ubah password AUTH-11. Keputusan PM masih tertunda (`docs/backend-gaps.md` §2 no. 1).

### F11 — Sedang · Penanganan error dan loading belum seragam

- **Lokasi:** `src/services/http.ts:40-48`, `src/app/register/otp.tsx:38`, `src/app/onboarding/category.tsx:25-27`, `address.tsx:38-40`, `src/app/(auth)/login.tsx:58`.
- **Acuan:** kontrak mengirim 422 dengan `details` per field, serta 429 `OTP_RESEND_LIMIT`/`ACCOUNT_LOCKED` dengan header `Retry-After`. TESTING_STRATEGY: "pesan error, retry".
- **Bukti aktual:**
  - `ApiError` tidak menyimpan `Retry-After` (sudah dibuktikan dengan stub), sehingga hitung mundur 90 detik di OTP tidak sinkron dengan batas server.
  - OTP menampilkan pesan umum "Data yang dikirim tidak valid." tanpa `details`. Helper `fieldErrors` sudah ada tetapi belum dipakai di Register.
  - Kegagalan memuat kategori atau kota hanya memunculkan alert, lalu daftar tampil "Kategori tidak ditemukan" tanpa tombol coba lagi.
  - `http()` tidak punya timeout.
  - Tombol Verifikasi OTP tidak menampilkan status loading, meski submit ganda sudah ditahan dengan `useRef`.
- **Dampak:** pengguna menerima pesan yang tidak bisa ditindaklanjuti dan tidak punya cara mencoba lagi tanpa keluar dari layar.

### F12 — Sedang · Foto KTP yang diganti tidak pernah dikirim ulang

- **Lokasi:** `src/app/onboarding/review.tsx:61-65`.
- **Bukti aktual:** KTP hanya diunggah jika draft belum punya dokumen bertipe `KTP`. Setelah percobaan submit pertama, foto KTP baru diabaikan tanpa pemberitahuan. Ini ditandai `TODO(BE)` karena aturan penggantian dokumen belum disepakati.
- **Dampak:** verifikator bisa menilai foto KTP lama yang salah.

### F13 — Rendah-Sedang · Pemilih foto memalsukan ukuran berkas dan tidak mendukung PDF

- **Lokasi:** `src/components/onboarding/photo-card.tsx:46`, `:54`.
- **Acuan:** ONB-03 (JPG/PNG/PDF ≤ 5 MB, dari kamera atau galeri).
- **Bukti aktual:** jika `asset.fileSize` tidak tersedia, ukuran diisi `1_887_436` (sekitar 1,8 MB), sehingga validasi 5 MB di klien terlewati dan UI menampilkan ukuran yang salah. Nama berkas jatuh ke `foto.jpg` walaupun MIME-nya berbeda. `mediaTypes: ["images"]` membuat PDF tidak bisa dipilih.
- **Dampak:** berkas besar baru ditolak oleh server (413) saat submit. Ini perlu diuji di perangkat iOS dan Android.

### F14 — Rendah-Sedang · Teks dan versi persetujuan belum sesuai BC-11

- **Lokasi:** `src/app/onboarding/review.tsx:41`, `:134-139`.
- **Acuan:** ONB-04/BC-11 (dua centang terpisah, yaitu S&K dan pengolahan data pribadi, dicatat beserta versinya). Kontrak `SubmitApplicationRequest.termsVersion/privacyVersion`.
- **Bukti aktual:** centang kedua berbunyi "Data yang saya isi benar dan saya izinkan BNI memverifikasinya". Teks ini tidak menyebut persetujuan pengolahan data pribadi. Submit pertama juga tidak mengirim versi dokumen.
- **Dampak:** berisiko pada kepatuhan UU PDP. Teks final perlu ditetapkan PM atau legal.

### F15 — Rendah · Pola akses sesi berbeda-beda antar service dan layar

- **Lokasi:** `home.tsx:51`, `review.tsx:47-48`, `revision.tsx:28-29`, `category.tsx:22`, `address.tsx:35` (helper `run` ditulis ulang di beberapa tempat), dibandingkan `src/services/account.ts:38-40` yang membungkus `withSession` di dalam service.
- **Bukti aktual:** 45 percabangan `useMock` di layar in-scope. Cabang mock melewati `withSession`, sehingga perilaku sesi tidak pernah teruji di demo. Ini akar masalah F2.
- **Dampak:** logika mode tersebar di layar, padahal `project-context.md` menyebut service yang memilih implementasi. Risiko regresi meningkat saat mode real dibuka.

### F16 — Rendah · Layar bergantung langsung pada fixture mock

- **Lokasi:** daftar impor di F4, terutama `password.tsx:29` (nama registrasi), `review.tsx:107` (nama pemilik rekening), `status.tsx:81`, `address.tsx:58` (alamat KTP), dan `business-info.tsx:35` (fallback kategori).
- **Acuan:** `docs/project-context.md`: "Screens should use these services rather than calling endpoints directly". Mock berada di `src/mocks/`.
- **Dampak:** data demo bisa bocor ke mode real dan batas antara layer service dan mock menjadi kabur.

### F17 — Rendah · Catatan `security: []` di dokumen integrasi kurang tepat

- **Lokasi:** `src/services/onboarding.ts:79`, `docs/phase-2-mobile-api.md` bagian "Onboarding, akses referensi", `docs/backend-gaps.md` §2 no. 4.
- **Bukti aktual:** `security: []` muncul pada 286 operasi di ekspor OpenAPI, termasuk `/payments` dan `/pos/status` yang jelas terproteksi, sementara skema `bearerAuth` didefinisikan terpisah. Nilai ini artefak ekspor Apidog, bukan keputusan khusus endpoint referensi.
- **Dampak:** pertanyaan ke backend sebaiknya diubah menjadi permintaan agar ekspor OpenAPI memuat `security` yang benar untuk semua endpoint.

### F18 — Rendah · Prototipe acuan diubah agar cocok dengan implementasi

- **Lokasi:** `docs/wondr merchant prototipe.html` (diff working tree: `onb-otp` berubah dari WhatsApp/HP ke email).
- **Dampak:** perubahan ini searah dengan PRD AUTH-02 (OTP lewat email). Namun mengubah dokumen acuan desain tanpa catatan menyulitkan pelacakan keputusan. Sebaiknya perubahan dicatat sebagai keputusan desain atau dikonfirmasi oleh pemilik prototipe.

### F19 — Rendah · Kode mati dan model status ganda

- **Lokasi:** `src/lib/validation.ts:19-23`, `:30`, direktori kosong `src/data/`, dan `src/types.ts:33` (`ApplicationStatus` lokal: draft/submitted/revision/approved) di samping `Application.status` dari API.
- **Dampak:** dua sumber status pengajuan, yaitu store lokal di mode mock dan API di mode real, memperbesar perbedaan perilaku antar mode.

### F20 — Rendah · Perubahan di luar cakupan tercampur dan menambah keterkaitan

- **Lokasi:** working tree (lihat inventaris). `src/mocks/auth.ts:4-5` kini bergantung pada `mocks/pos` dan `mocks/session`. `src/mocks/home.ts:2-5` bergantung pada mock pembayaran, notifikasi, dan POS.
- **Dampak:** fase integrasi Home, Onboarding, dan Register tidak bisa di-review atau di-revert terpisah dari M2–M7. Perubahan pada mock POS bisa mengubah demo Home dan login.

## 4. Ruang perbaikan

Perkiraan usaha: **S** di bawah ½ hari, **M** ½–2 hari, **L** lebih dari 2 hari (termasuk koordinasi).

### Perlu ditangani sebelum integrasi backend

| # | Usulan perubahan | Manfaat | Usaha | Temuan |
| --- | --- | --- | --- | --- |
| 1 | Sepakati mapping field ONB-01 → `UpsertApplicationRequest`: nama tampil QRIS (dari nama usaha atau field baru), titik peta, omzet, data pemilik dari jalur utama, nama pemilik rekening, unggah KTP dan selfie. Simpan draft per langkah dengan `PUT` parsial. | Submit real bisa selesai, dan draft bisa dilanjutkan sesuai ONB-01 | L | F1 |
| 2 | Buat mock ringkasan menghitung kekurangan dengan aturan yang sama seperti kontrak (owner, business, bankAccount, dan 4 dokumen wajib), lalu hapus seed KTP/selfie VALID. | Demo tidak lagi menutupi data yang kurang | S | F1 |
| 3 | Setelah PM menetapkan urutan, susun Register real: `register` → `verifyOtp` → `login` (atau token dari backend) → simpan sesi sebelum onboarding. Tangani 403 `ACCOUNT_NOT_VERIFIED` di login dengan membuka layar OTP. Hapus fallback `DUMMY_ACCOUNT` untuk nama. | Pengguna baru bisa mendaftar dan langsung punya sesi | M | F2 |
| 4 | Di `withSession`, saat refresh gagal (401), panggil `useSession.logout()`, reset store, lalu arahkan ke `/login` dengan pesan "Sesi berakhir". Pertimbangkan menyimpan refresh token di `expo-secure-store` dan memulihkannya di splash. | Sesi kedaluwarsa ditangani dengan rapi dan sesuai AUTH-03 | M | F3 |
| 5 | Ubah `app.config.js` agar mock hanya aktif jika env bernilai `"true"`. Gagalkan build atau tampilkan banner jika mode real tidak punya `EXPO_PUBLIC_API_BASE_URL`. Tampilkan penanda "DEMO" di UI saat mock aktif. | Mencegah build rilis berjalan dalam mode demo | S | F4 |
| 6 | Pindahkan pemilihan sesi ke service: service menerima `withSession` sendiri seperti `account.ts`. Hapus helper `run` dan percabangan `useMock ? x("") : withSession(x)` dari layar. Mock juga harus melalui `withSession`. | Satu jalur kode untuk kedua mode, dan masalah sesi muncul di demo | M | F15, F2 |
| 7 | Konfirmasi arti `merchantId` dan `isVerified` di `UserProfile`. Tambahkan `isVerified` ke tipe `Me`. Arahkan login berdasarkan `GET /onboarding/application` jika aturan `merchantId` tidak dijamin. | Routing OWNER yang belum disetujui tetap benar | S | F5 |
| 8 | Samakan aturan password dengan keputusan PM dan pakai satu sumber aturan untuk Register dan ubah password. | Tidak ada penolakan yang bertentangan dengan backend | S | F10 |
| 9 | Tambahkan `retryAfter` ke `ApiError`. Gunakan nilainya untuk hitung mundur OTP dan pesan akun terkunci. Petakan `details` 422 ke field. Tambahkan timeout (`AbortController`) di `http()`. | Pesan error bisa ditindaklanjuti dan request tidak menggantung | S | F11 |

### Penyempurnaan opsional

| # | Usulan perubahan | Manfaat | Usaha | Temuan |
| --- | --- | --- | --- | --- |
| 10 | Format jam dan tanggal dengan `timeZone: "Asia/Jakarta"` di `timeHM`, `dateLong`, dan `dateTime`. Pakai WIB juga untuk "hari ini" di mock. | Jam benar untuk merchant WITA/WIT, dan perilaku mock sama dengan real | S | F9, F7 |
| 11 | Saring mock Home ke SUCCESS saja dan tampilkan nama usaha (`GET /merchant`, sudah ada di `account.merchant`) di beranda. | Demo sesuai BC-40 dan HOME-01 | S | F7 |
| 12 | Minta parameter urutan atau ringkasan agregat dari backend, misalnya memakai ulang `/analytics/revenue` untuk total hari ini, agar tidak perlu memuat semua halaman. | Lebih sedikit request dan urutan yang terjamin | S (FE) + BE | F8 |
| 13 | Tambahkan linimasa `statusHistory`, nomor pengajuan, alasan penolakan, dan tenggat revisi di layar status. Buat mock status memakai `onboarding.get`. | Memenuhi ONB-05/06/10, dan mock menguji layar yang sama | M | F6, F19 |
| 14 | Tampilkan tombol "Coba lagi" saat referensi gagal dimuat, dan status loading di tombol Verifikasi OTP. | Pengguna bisa pulih tanpa keluar dari layar | S | F11 |
| 15 | Saat ukuran berkas tidak diketahui, baca ukurannya dengan `expo-file-system` dan jangan memakai angka palsu. Tambahkan pilihan dokumen PDF jika PM memintanya. | Validasi 5 MB berlaku di klien | S | F13 |
| 16 | Kirim ulang KTP setelah aturan penggantian dokumen disepakati (DELETE lalu POST). | Verifikator menerima foto terbaru | S | F12 |
| 17 | Hapus `accountSchema`, `AccountForm`, `KtpForm`, dan `src/data/`. Pindahkan data yang memang konten (misalnya jadwal settlement) dari `mocks/fixtures` ke `constants/`. | Batas service dan mock lebih jelas | S | F16, F19 |
| 18 | Pisahkan commit in-scope dari M2–M7, dan kurangi ketergantungan `mockAuth`/`mockHome` pada mock POS. | Review dan revert bisa dilakukan per fase | S | F20 |
| 19 | Tambahkan test runner (misalnya `jest-expo`) dan jadikan skenario stub di laporan ini test permanen. | Regresi kontrak terdeteksi otomatis | M | Semua |

## 5. Hasil verifikasi

### Perintah yang dijalankan

| Perintah | Hasil |
| --- | --- |
| `npx tsc --noEmit` | Lulus (exit 0, tanpa error) |
| `npx expo lint` | Lulus (exit 0, tanpa peringatan). `.env` dimuat dengan `EXPO_PUBLIC_USE_MOCK=true`. |
| `git log`, `git show --stat/--name-status 428c47e`, `git diff`, `git status` | Dipakai untuk menentukan baseline dan inventaris |
| Pengurai kontrak OpenAPI (Node + `js-yaml` dari `node_modules`) | Memeriksa method, path, body, respons, dan kode error untuk 15 endpoint |
| Harness Node sementara (transpilasi dengan `typescript` dari `node_modules`, stub `expo-constants` dan `react-native`, alias `@/`) | Menjalankan service, mock, dan store asli tanpa mengubah repo. Skrip disimpan di direktori sementara, bukan di repo. |

Typecheck mencakup adapter mock dan real. `mockAuth`, `mockHome`, dan `mockOnboarding` dianotasi dengan `AuthService`, `HomeService`, dan `OnboardingService` yang sama dengan adapter real, sehingga perbedaan bentuk akan gagal di typecheck. Catatan: tipe kontrak ditulis manual, bukan dihasilkan dari OpenAPI. Contohnya, `Me` tidak memuat `isVerified`, dan `Summary.missing` tidak memuat `section`.

### Smoke test service mock (`EXPO_PUBLIC_USE_MOCK=true`), 27/28 lulus

- **Register:** payload valid; email duplikat (tidak peka huruf besar-kecil) → 409; HP duplikat → 409; input tidak valid → 422 dengan 4 `details`; OTP 5 digit → 422; OTP 6 digit apa pun diterima; kirim ulang ke-4 dalam 15 menit → 429 `OTP_RESEND_LIMIT`.
- **Sesi:** login mock menerima password `x`. Respons tidak memuat `merchantId`. Sesi tanpa token (seperti setelah simulasi disetujui) membuat `withSession` gagal dengan "Silakan masuk kembali."
- **Home:** bentuk data lengkap (44 transaksi, 2 outlet, unread 2, POS nonaktif). **GAGAL:** data mengandung status `EXPIRED` (F7).
- **Onboarding:** draft awal; ringkasan belum lengkap; 6 MB → 413; GIF → 415; simpan dan unggah dua foto; ringkasan dianggap lengkap tanpa data pemilik, rekening, atau usaha (F1); submit tanpa persetujuan → 422; submit → SUBMITTED; simpan atau unggah setelah submit → 409; NEED_REVISION → catatan foto depan; unggah ulang, hapus yang lama, kirim ulang → SUBMITTED; APPROVED; reset → draft baru.

### Adapter real dengan HTTP stub (`EXPO_PUBLIC_USE_MOCK=false`), 23 skenario

Semua skenario berjalan sesuai yang diamati. Beberapa justru mengonfirmasi kelemahan, seperti yang ditandai di bawah.

- `POST /auth/login` tanpa bearer, dengan body `{identifier, password}`. Base URL dengan `/` di akhir dinormalisasi.
- `POST /auth/register` sesuai `RegisterRequest`. `otp/verify` dan `otp/resend` mengirim `purpose: REGISTRATION`, dan respons 204 diterima.
- Error 422 → `ApiError` dengan `details` dan `requestId`. Respons 502 non-JSON → pesan fallback dan `X-Request-Id`. Body 200 kosong → "Respons API tidak valid." **`Retry-After` pada 429 tidak dibawa** (F11).
- Home: `dateFrom=dateTo=2026-12-11` untuk 00.30 WIB; halaman 2 ikut diambil; semua request membawa bearer; CASH dibuang; deduplikasi berjalan dan hasil diurutkan dari yang terbaru; `unread` dibaca dari `meta.total`. **Request transaksi terakhir tidak membawa parameter urutan** (F8).
- Onboarding: multipart `type` dan `file` tanpa `Content-Type` JSON; ID dokumen di-encode; referensi mengirim bearer.
- Sesi: dua request paralel yang mendapat 401 hanya memicu satu refresh, lalu dicoba ulang dengan token baru. Jika retry tetap 401, error diteruskan tanpa loop. **Jika refresh gagal, sesi tidak dibersihkan** (F3).
- Tanpa `EXPO_PUBLIC_API_BASE_URL`: muncul error "URL API belum dikonfigurasi."

### Belum terverifikasi

| Bagian | Alasan |
| --- | --- |
| UI di simulator atau perangkat (iOS dan Android): navigasi, pemilih foto kamera/galeri, unggah multipart RN `{uri, name, type}`, isi otomatis OTP | Mesin audit hanya punya Command Line Tools (tanpa `simctl`), dan `adb`/emulator tidak ada. Tidak ada perangkat yang terhubung. |
| End-to-end mode real ke staging | URL backend staging belum tersedia (`docs/backend-gaps.md` §2 no. 12). Integrasi real hanya diverifikasi lewat kode, kontrak, dan HTTP stub. |
| Kesesuaian kontrak terhadap implementasi backend sebenarnya (urutan `/payments`, arti `merchantId`, format `revisionFields`) | Butuh backend atau konfirmasi tim backend |
| `npx expo-doctor` | Tidak dijalankan karena memerlukan akses jaringan dan berada di luar kebutuhan lint/typecheck `AGENTS.md` |
| Test otomatis repo | Repo belum punya test runner atau berkas test |

## 6. Catatan untuk PM dan tim backend

| # | Topik | Alur | Ketidaksesuaian atau ambiguitas | Keputusan yang dibutuhkan |
| --- | --- | --- | --- | --- |
| 1 | Urutan Register dan OTP | Register | Kontrak membuat akun (dengan password) sebelum OTP, sedangkan prototipe meminta OTP sebelum password. Kontrak tidak menyebut cara mendapatkan token setelah OTP. | PM: urutan langkah final. BE: apakah `otp/verify` mengembalikan token atau klien harus login; perilaku 403 `ACCOUNT_NOT_VERIFIED` dan pemulihan akun pending. |
| 2 | Rekening, HP, OCR, dan liveness | Register | Prototipe memeriksa rekening BNI, kecocokan HP, OCR KTP, dan liveness, tetapi tidak ada endpoint untuk itu. PRD mengecualikan e-KYC produksi. | PM: apakah langkah ini dipertahankan sebagai simulasi, dihapus, atau dipindah ke onboarding. |
| 3 | Aturan password | Register, ubah password | UI: 8–12 karakter, huruf besar/kecil, karakter spesial. PRD/kontrak: minimal 8 karakter, huruf dan angka. | PM: satu aturan final. BE: validasi yang sama di server. |
| 4 | Urutan dan field Onboarding | Onboarding | Urutan prototipe berbeda dari ONB-01. `displayNameQris`, titik peta, omzet, alamat pemilik, dan selfie KTP belum dikumpulkan. Jenis pengajuan QRIS/EDC, skala usaha, bentuk usaha, tahun berdiri, dan referral tidak punya field di kontrak. | PM: daftar field wajib dan urutannya. BE: nilai master omzet, field tambahan atau keputusan untuk membuangnya, serta aturan "lengkap" pada ringkasan. |
| 5 | Arti `merchantId` dan `isVerified` | Login | Login mengarahkan ke Home jika `merchantId` terisi. Kontrak tidak menyebut kapan `merchantId` dibuat. | BE: apakah `merchantId` bernilai `null` sampai APPROVED. Jika tidak, field apa yang menandakan merchant aktif. |
| 6 | Revisi | Onboarding | Format `revisionFields` belum ditetapkan, dan UI hanya mendukung revisi dua foto usaha. Kontak Merchant Care masih kosong. | BE: format `revisionFields` dan aturan penggantian dokumen bertipe sama. PM: kontak Merchant Care dan cakupan revisi field. |
| 7 | Urutan dan agregat `/payments` | Home | Tidak ada parameter urutan. Total hari ini membutuhkan semua halaman. | BE: jaminan urutan terbaru di semua halaman, atau parameter `sort`/ringkasan harian. |
| 8 | Nama usaha, outlet, settlement | Home | HOME-01 meminta nama usaha. Pemilih outlet dan tab settlement hanya terisi di mock dan berada di luar cakupan PRD. | PM: apakah pemilih outlet dan tab settlement disembunyikan di mode real. BE: konfirmasi `/merchant` untuk nama usaha. |
| 9 | `security` di OpenAPI | Semua | Semua 286 operasi berisi `security: []` padahal skema `bearerAuth` ada. | BE: perbaiki ekspor agar endpoint terproteksi menyatakan `bearerAuth`, termasuk kebijakan untuk `/reference/*`. |
| 10 | Teks persetujuan | Onboarding | Centang kedua tidak menyebut pengolahan data pribadi, dan versi dokumen tidak dikirim. | PM/legal: teks final dan nomor versi S&K serta kebijakan privasi. |
| 11 | Lingkungan | Semua | URL staging belum ada, dan mock aktif secara default jika env tidak tepat. | BE/DevOps: URL staging. Tim FE: profil EAS dengan `EXPO_PUBLIC_USE_MOCK=false` yang eksplisit. |
