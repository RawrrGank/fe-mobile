# Rencana Implementasi Mobile Wondr Merchant

## 1. Konteks dan kondisi awal

Integrasi fase 2 mencakup Home, Onboarding, dan Register. Gunakan layar, komponen, dan navigasi yang sudah ada. Login, refresh, dan logout OWNER mendukung akses ke Home dan Onboarding. Milestone berikutnya memperluas slicing mobile berdasarkan PRD dan prototipe.

| Alur | Integrasi saat ini | Pekerjaan lanjutan |
| --- | --- | --- |
| Home | `GET /payments`, `GET /notifications?unreadOnly=true`, `GET /pos/status` | Validasi paginasi, batas hari WIB, dan urutan transaksi di staging. |
| Onboarding | Referensi kategori dan kota, baca dan simpan pengajuan, unggah dan hapus dokumen, cek kelengkapan, submit dan revisi foto usaha | Validasi data wajib, pemulihan draft, dan aturan revisi yang disepakati. Tangani galat rekening pencairan ONB-12 (`BANK_ACCOUNT_NOT_FOUND`, `BANK_ACCOUNT_HOLDER_MISMATCH`, `BANK_ACCOUNT_ALREADY_LINKED`). |
| Register | UI berjalan dengan mock. Adapter real tersedia untuk `POST /auth/register`, `POST /auth/otp/verify`, dan `POST /auth/otp/resend`. Backend sudah menyediakan `POST /onboarding/bank-account/check` (ONB-13) untuk langkah 1, belum dipakai | Sambungkan langkah 1 ke cek rekening + HP (ONB-13). Sambungkan register dan OTP setelah PM dan backend menyepakati urutan langkah. |
| Sesi OWNER | `POST /auth/login`, `POST /auth/refresh`, dan `POST /auth/logout` | Validasi bearer, alur kedaluwarsa token, dan routing berdasarkan kondisi akun. |
| Settlement | Tab Settlement di Home masih fixture (`buildSettlements`); mode real menampilkan "Data settlement belum tersedia" | Sambungkan ke `GET /settlements`, `/settlements/upcoming`, `/settlements/{id}` dan notifikasi `SETTLEMENT_SUCCESS` (M8). |

## 2. Keputusan produk dan cakupan

- **Settlement simulasi (diputuskan 15 Des 2026, PRD v2.1 §3.14).** Dana QRIS dicairkan ke rekening simulasi wondr milik OWNER **5 kali sehari** (08.00, 11.00, 14.00, 17.00, 20.00 WIB). OWNER melihat riwayat dan rincian settlement di mobile (STL-04), menerima notifikasi `SETTLEMENT_SUCCESS` dan email laporan (NOTIF-06). Layar `M.setl` dan `M.setd` di prototipe menjadi acuan. Settlement dana sungguhan tetap di luar cakupan.
- **Rekening pencairan dan pendaftaran (ONB-12, ONB-13).** Nomor rekening di onboarding harus rekening simulasi wondr yang terdaftar, aktif, belum dipakai merchant lain, dan atas nama yang sama. Langkah 1 pendaftaran memakai cek rekening + HP publik sebelum akun dibuat. Pembaruan HP digital (foto KTP + liveness) tetap simulasi.
- **Multi-outlet dan notifikasi suara.** Prototipe memuat pemilih outlet dan `M.suara`. PRD mengecualikan multi-outlet dan belum menetapkan pengaturan suara. Catat sebagai referensi demo dan minta keputusan PM sebelum menambah layar suara atau mengubah pemilih outlet yang sudah ada.
- **QRIS katalog.** Prototipe menempatkan pilihan katalog di alur pembuatan QR. PRD memisahkan Terima Pembayaran dengan nominal manual dari checkout POS yang mencatat order dan mereservasi stok. Gunakan layout katalog dan ringkasan prototipe untuk Mode Kasir.
- **Fitur web dan sistem eksternal.** Dashboard web, impor CSV, unduhan QRIS siap cetak khusus web, backoffice, dan simulator pembayaran berada di luar pekerjaan slicing mobile. Keputusan verifikator, callback pembayaran, dan retry notifikasi diuji melalui dampaknya pada layar serta data mobile.

[PRD v2.1](<PRD - wondr Merchant.md>) · [Handoff settlement & ONB-12/13](settlement-handoff.md) · [Prototipe HTML](<wondr merchant prototipe.html>)

## 3. Arsitektur dan konvensi

Gunakan Expo Router di `src/app/`, Zustand untuk state aplikasi, serta interface TypeScript yang sama untuk adapter real dan mock. Service real memakai `http()`. Simpan fixture demo di `src/mocks/`.

Salin `.env.example` ke `.env`. Gunakan `EXPO_PUBLIC_USE_MOCK=true` untuk demo. Untuk staging, isi `EXPO_PUBLIC_API_BASE_URL` dengan URL lengkap beserta prefix API, set `EXPO_PUBLIC_USE_MOCK=false`, lalu muat ulang aplikasi atau mulai ulang Metro. Pergantian mode memakai konfigurasi yang sama untuk semua service.

Suatu alur siap dinyatakan selesai setelah lint dan typecheck lulus, skenario utama dan kegagalan lulus di mode yang relevan, serta setiap dependensi backend yang tersisa memiliki dampak dan keputusan yang terdokumentasi. Status demo, pemeriksaan adapter dengan HTTP stub, dan hasil staging dicatat secara terpisah.

[Strategi Pengujian](TESTING_STRATEGY.md) · [Konteks proyek](project-context.md) · [Kontrak OpenAPI](wondr_merchant_api_full.md)

## 4. Data yang dipakai mobile

Sesi OWNER menentukan akses Home dan Onboarding. Draft pengajuan menyimpan data usaha, kode referensi, dokumen, dan persetujuan. Home membaca pembayaran QRIS sukses dengan batas hari WIB. Mode Kasir menautkan order, pembayaran, dan pergerakan stok melalui ID dari backend.

## 5. Milestone

Status 10 Des 2026: slicing M3–M7 sudah masuk kode dengan adapter real dan mock bertipe. Verifikasi yang sudah dan belum dilakukan dicatat di [Strategi Pengujian](TESTING_STRATEGY.md), dan dependensi backend di [catatan fase 2](phase-2-mobile-api.md). Push FCM (NOTIF-02), lupa password, dan pengaturan suara belum dikerjakan. Settlement dan cek rekening pendaftaran (M8) sudah tersedia di backend per 15 Des 2026 dan belum dikerjakan di mobile.

### M0 — Fondasi integrasi mobile `[Bersama]`

- **Tujuan** Menyediakan alur demo saat backend dikembangkan.
- **Komponen** Konfigurasi environment, HTTP client, bearer dan refresh, adapter bertipe, fixture, dan komponen UI bersama. Fondasi ini sudah tersedia.
- **Dependensi** Kontrak API dan konfigurasi Expo.
- **Definisi selesai** Lint dan typecheck lulus. Uji mock dan HTTP stub memeriksa pemilihan adapter, payload, error validasi, dan respons 204. Verifikasi koneksi staging setelah URL tersedia.

### M1 — Identitas dan onboarding `[A]`

- **Tujuan** Membawa OWNER dari registrasi hingga status pengajuan.
- **Komponen** Tambahkan alur lupa password dan status akun terkunci (AUTH-04/06). Lengkapi status dengan linimasa, penolakan, pratinjau berkas, dan revisi yang diperlukan (ONB-01–07, ONB-09–11). Selesaikan keputusan Register real (AUTH-01/02) sebelum mengubah urutan prototipe. Cek rekening + HP langkah 1 (ONB-13) dan galat rekening pencairan (ONB-12) dikerjakan di M8.
- **Dependensi** M0. Register real menunggu keputusan kanal OTP, urutan password, dan sumber identitas. Onboarding menunggu mapping field wajib, draft, dan aturan penggantian dokumen.
- **Definisi selesai** Uji registrasi mock, validasi, revisi dan reset. Di staging, uji registrasi sesuai kontrak yang disepakati, refresh setelah 401, draft belum lengkap, serta routing setelah keputusan verifikator.

### M2 — Pembayaran QRIS dan mutasi `[B]`

- **Tujuan** Memungkinkan OWNER menerima pembayaran dan menelusuri mutasinya.
- **Komponen** Dari FAB Home, slicing QRIS statis beserta unduh/bagikan (`M.qris`), keypad nominal (`M.dynman`), QR aktif/kedaluwarsa (`M.dynqr`), dan hasil lunas (`M.dynpaid`). Ganti placeholder mutasi dengan daftar dan detail (`M.trxl`, `M.trxd`). Gunakan kontrak QRIS/pembayaran yang relevan dan data merchant hasil persetujuan (QR-01/02/03/09/10/11, POS-14).
- **Dependensi** M0 dan sesi OWNER aktif untuk staging. Konfirmasi urutan default mutasi.
- **Definisi selesai** Uji bagikan QR statis, nominal di luar batas, QR lunas atau kedaluwarsa, dan mutasi terpaginasikan pada pergantian hari WIB.

### M3 — Notifikasi, profil, dan analitik `[B]`

- **Tujuan** Menghubungkan kejadian pembayaran dan akun ke layar yang relevan.
- **Komponen** Slicing pusat notifikasi dan profil dari `M.notif` dan `M.akun`, termasuk baca satu/semua, status pengajuan, aktivitas pembayaran, dan ubah password. Grafik uang masuk tujuh hari dan estimasi MDR mengikuti PRD (NOTIF-01–04, AUTH-10/11, ANL-05, QR-08). Konfirmasi mekanisme push, deep link, serta pembaruan layar pembayaran ≤3 detik dengan backend.
- **Dependensi** M0, sesi akun, dan tujuan navigasi pembayaran dari M2.
- **Definisi selesai** Badge sesuai jumlah belum dibaca, ketuk notifikasi membuka tujuan yang benar, dan grafik memakai tujuh hari WIB. Uji perubahan layar Lunas dalam ≤3 detik setelah callback valid di staging.

### M4 — Aktivasi dan navigasi POS `[C]`

- **Tujuan** Membuka navigasi POS sesuai status merchant dan role.
- **Komponen** Ganti placeholder kartu POS dengan penjelasan dan konfirmasi (`M.pos`). Setelah aktif, tampilkan menu Produk, Stok, Akun Kasir, Transaksi, Laporan, dan akses Mode Kasir tanpa login ulang. Siapkan penonaktifan dengan penanganan order pending serta panduan opsional (HOME-02/03, FEAT-01–04, AUTH-07/09).
- **Dependensi** M0 dan sesi OWNER aktif.
- **Definisi selesai** Menu muncul setelah aktivasi tanpa login ulang. Uji akses langsung oleh role yang dibatasi dan penolakan nonaktivasi saat order masih pending.

### M5 — Katalog, stok, dan akun kasir `[C]`

- **Tujuan** Menyiapkan produk dan kasir untuk checkout.
- **Komponen** Gunakan `M.produk` dan `M.pform` untuk daftar dan form produk. Lengkapi pengelolaan kategori, pencarian/filter, status produk, foto, stok masuk/koreksi, serta riwayat dan stok menipis (PRD-01–07). Tambahkan daftar/detail akun kasir, pembuatan akun, status, reset password, dan riwayat login (AUTH-05, CSH-01–03). Gunakan kontrak katalog/stok/kasir untuk merancang layar mobile yang belum lengkap di prototipe.
- **Dependensi** M4 untuk akses melalui navigasi POS.
- **Definisi selesai** Uji produk nonaktif, koreksi stok dengan catatan, larangan stok negatif, serta penolakan login kasir nonaktif.

### M6 — Checkout dan mode Kasir `[C]`

- **Tujuan** Menyelesaikan transaksi dari keranjang sampai struk.
- **Komponen** Adaptasi `M.khome`, `M.kakun`, `M.dyncat`, dan `M.dynrev` untuk login kasir, profil, grid, dan keranjang. Lengkapi validasi keranjang di server, checkout tunai dan QRIS, cek status, pembatalan dan buka kembali order pending, struk, riwayat sendiri, logout, serta layout ponsel/tablet (AUTH-08/11, POS-01–06, POS-09, POS-13–17). Bergantung pada aktivasi POS, katalog, dan sesi kasir.
- **Dependensi** M4–M5, sesi kasir dan status pembayaran QRIS.
- **Definisi selesai** Uji tunai dan kembalian, perebutan stok terakhir, buka ulang QR pending, pembatalan, serta berbagi struk pada perangkat.

### M7 — Refund dan laporan penjualan `[C]`

- **Tujuan** Memungkinkan OWNER merekonsiliasi order dan refund.
- **Komponen** Tambahkan daftar dan detail order lintas kasir, refund penuh dengan alasan, laporan penjualan, rincian per kasir, dan estimasi laba jika diprioritaskan (POS-07/08/10–12). Gunakan skenario checkout dari paket sebelumnya untuk mengisi fixture dan staging.
- **Dependensi** M6 untuk data order dan transaksi staging.
- **Definisi selesai** Uji refund penuh dalam batas tujuh hari WIB, pemulihan stok, dan laporan yang mencatat refund pada tanggal refund.

### M8 — Settlement dan rekening pencairan `[A rekening / B settlement]`

- **Tujuan** OWNER memakai rekening simulasi wondr yang valid saat mendaftar dan onboarding, lalu melihat dana QRIS yang sudah dicairkan.
- **Komponen** Langkah 1 pendaftaran memanggil `POST /onboarding/bank-account/check` (ONB-13): `NOT_FOUND` dan `ALREADY_LINKED` ditolak di layar, HP beda membuka alur `phone-mismatch`, HP cocok atau belum terdaftar lanjut. Onboarding memetakan galat ONB-12 ke langkah Rekening. Service `settlements` (real + mock) untuk daftar, detail, dan jadwal berikutnya. Tab Settlement Home, layar daftar dan detail (`M.setl`, `M.setd`), status Berhasil/Gagal, notifikasi `SETTLEMENT_SUCCESS` yang membuka detail, dan label rekening di Akun (STL-04, NOTIF-06). Rincian file dan kontrak ada di [handoff](settlement-handoff.md).
- **Dependensi** Backend M8 (sudah siap), rekening simulasi yang dibuat SUPER_ADMIN di backoffice, serta M1 dan M3 untuk alur pendaftaran dan notifikasi.
- **Definisi selesai** Uji rekening tidak terdaftar, sudah dipakai, HP beda, dan batas 429 di langkah 1. Uji submit dengan nama pemilik berbeda. Di staging, jalankan settlement manual dari backoffice lalu pastikan tab Settlement, detail, notifikasi, dan jadwal berikutnya (mis. 12.30 WIB → 14.00, setelah 20.00 → 08.00 besok) sesuai. Mode mock tetap berjalan.

## 6. Pembagian tim dan pekerjaan paralel

Usulan pembagian domain menempatkan identitas dan onboarding pada track A, pembayaran dan notifikasi pada B, serta POS pada C. Setelah M0, ketiga track dapat melakukan slicing dengan fixture secara paralel. Saat hanya ada dua developer, A dan B dapat digabung. Jumlah developer dan penanggung jawab aktual mengikuti tim.

## 7. Urutan eksekusi

Mulai dengan regresi M0. Lanjutkan M1, M2, dan M4 dengan fixture yang sesuai. Hubungkan M3 setelah tujuan navigasi M2 tersedia. Untuk POS, kerjakan M4 → M5 → M6 → M7. M8 dapat dikerjakan setelah M1 (bagian pendaftaran dan onboarding) dan M3 (notifikasi). Uji integrasi setiap milestone di staging saat dependensinya tersedia dan rekam gap di [catatan fase 2](phase-2-mobile-api.md).
