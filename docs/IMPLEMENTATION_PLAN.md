# Rencana Implementasi Mobile Wondr Merchant

> Status terbaru implementasi dan verifikasi ada di [audit integrasi](frontend-integration-audit.md). Bagian kondisi awal dan milestone mendokumentasikan urutan rencana.

## 1. Konteks dan kondisi awal

Integrasi fase 2 mencakup Home, Onboarding, dan Register. Gunakan layar, komponen, dan navigasi yang sudah ada. Login, refresh, dan logout OWNER mendukung akses ke Home dan Onboarding. Milestone berikutnya memperluas slicing mobile berdasarkan PRD dan prototipe.

| Alur | Integrasi saat ini | Pekerjaan lanjutan |
| --- | --- | --- |
| Home | `GET /payments`, `GET /notifications?unreadOnly=true`, `GET /pos/status` | Validasi paginasi, batas hari WIB, dan urutan transaksi di staging. |
| Onboarding | Referensi kategori dan kota, baca dan simpan pengajuan, unggah dan hapus dokumen, cek kelengkapan, submit dan revisi foto usaha | Validasi data wajib, pemulihan draft, dan aturan revisi yang disepakati. Tangani galat rekening pencairan ONB-12 (`BANK_ACCOUNT_NOT_FOUND`, `BANK_ACCOUNT_HOLDER_MISMATCH`, `BANK_ACCOUNT_ALREADY_LINKED`). |
| Register | UI berjalan dengan mock. Adapter real tersedia untuk `POST /auth/register`, `POST /auth/otp/verify`, dan `POST /auth/otp/resend`. Backend sudah menyediakan `POST /onboarding/bank-account/check` (ONB-13) untuk langkah 1, belum dipakai | Sambungkan langkah 1 ke cek rekening + HP (ONB-13). Sambungkan register dan OTP setelah PM dan backend menyepakati urutan langkah. |
| Sesi OWNER | `POST /auth/login`, `POST /auth/refresh`, dan `POST /auth/logout` | Validasi bearer, alur kedaluwarsa token, dan routing berdasarkan kondisi akun. |
| Settlement | Tab Settlement Home serta layar daftar dan detail memakai `services/settlements.ts` dengan fixture demo; adapter real masih `TODO(BE)` sehingga mode real menampilkan "Data settlement belum tersedia" | Sambungkan ke `GET /settlements`, `/settlements/upcoming`, `/settlements/{id}` dan notifikasi `SETTLEMENT_SUCCESS` (M9). |

## 2. Keputusan produk dan cakupan

- **Settlement simulasi (diputuskan 15 Des 2026, PRD v2.1 §3.14).** Dana QRIS dicairkan ke rekening simulasi wondr milik OWNER **5 kali sehari** (08.00, 11.00, 14.00, 17.00, 20.00 WIB). OWNER melihat riwayat dan rincian settlement di mobile (STL-04), menerima notifikasi `SETTLEMENT_SUCCESS` dan email laporan (NOTIF-06). Layar `M.setl` dan `M.setd` sudah dibuat dengan fixture demo di M8; adapter real disambungkan di M9. Settlement dana sungguhan tetap di luar cakupan.
- **Rekening pencairan dan pendaftaran (ONB-12, ONB-13).** Nomor rekening di onboarding harus rekening simulasi wondr yang terdaftar, aktif, belum dipakai merchant lain, dan atas nama yang sama. Langkah 1 pendaftaran memakai cek rekening + HP publik sebelum akun dibuat. Pembaruan HP digital (foto KTP + liveness) tetap simulasi.
- **Multi-outlet (diputuskan 15 Des 2026, PRD v2.2 §3.15).** Multi-outlet kini masuk cakupan. Setiap outlet punya QRIS statis dan NMID sendiri, rekening pencairan yang dipilih dari rekening milik OWNER, dan kasir yang ditempatkan di outlet itu. Tambah, ubah, ganti rekening, serta nonaktif/aktifkan outlet wajib dikonfirmasi OTP email (OUT-07). Beranda, mutasi, grafik, laporan, transaksi POS, dan settlement punya pemilih outlet dengan pilihan "Semua outlet" (OUT-09). Login kasir memakai kode outlet + username + password (AUTH-08). Katalog dan stok tetap bersama untuk semua outlet (BC-51); keputusan stok direvisi di PRD v2.3, lihat butir berikut. Pemilih outlet prototipe dipakai di mode real mulai M10.
- **Notifikasi suara.** Prototipe memuat `M.suara`; PRD belum menetapkan pengaturan suara. M8 menggunakan fixture demo untuk pengaturan suara dan filter outlet. Cakupan di luar demo mengikuti keputusan PM.
- **Stok per outlet (diputuskan 21 Des 2026, PRD v2.3).** Katalog dan harga tetap per merchant, tetapi jumlah stok, stok menipis, dan riwayat stok per outlet (BC-51, PRD-10). Kasir boleh mencatat stok masuk di outletnya (POS-18). Transfer stok antaroutlet di luar cakupan. Diimplementasikan di M11.
- **Katalog per outlet (diputuskan 21 Des 2026, PRD v2.4).** Kategori, produk, dan harga kini milik satu outlet, dengan salin katalog ganti-total dari outlet lain (PRD-11). Backend M11 sudah tersedia, dan dukungan mobile (pemilih outlet di Kategori dan Produk & Stok, salin katalog) sudah ada di kode. Mobile belum punya milestone tersendiri untuk ini.
- **Paket produk (diputuskan 22 Des 2026, PRD v2.5, usulan default).** OWNER membuat paket berharga tetap dari ≥ 2 produk satuan outlet yang sama (PRD-12). Paket tidak punya stok sendiri: stoknya diturunkan dari stok komponen, dan penjualan memotong stok komponen (BC-54). Struk menampilkan paket dengan rinciannya, dan laporan menampilkan penjualan per paket serta per produk (BC-56). Direncanakan di M12.
- **QRIS katalog.** Prototipe menempatkan pilihan katalog di alur pembuatan QR. PRD memisahkan Terima Pembayaran dengan nominal manual dari checkout POS yang mencatat order dan mereservasi stok. Gunakan layout katalog dan ringkasan prototipe untuk Mode Kasir.
- **Fitur web dan sistem eksternal.** Dashboard web, impor CSV, unduhan QRIS siap cetak khusus web, backoffice, dan simulator pembayaran berada di luar pekerjaan slicing mobile. Keputusan verifikator, callback pembayaran, dan retry notifikasi diuji melalui dampaknya pada layar serta data mobile.

[PRD v2.5](<PRD - wondr Merchant.md>) · [Handoff settlement & ONB-12/13](settlement-handoff.md) · [Handoff multi-outlet](multi-outlet-handoff.md) · [Prototipe HTML](<wondr merchant prototipe.html>)

## 3. Arsitektur dan konvensi

Gunakan Expo Router di `src/app/`, Zustand untuk state aplikasi, serta interface TypeScript yang sama untuk adapter real dan mock. Service real memakai `http()`. Simpan fixture demo di `src/mocks/`.

Salin `.env.example` ke `.env`. Gunakan `EXPO_PUBLIC_USE_MOCK=true` untuk demo. Untuk staging, isi `EXPO_PUBLIC_API_BASE_URL` dengan URL lengkap beserta prefix API, set `EXPO_PUBLIC_USE_MOCK=false`, lalu muat ulang aplikasi atau mulai ulang Metro. Pergantian mode memakai konfigurasi yang sama untuk semua service.

Suatu alur siap dinyatakan selesai setelah lint dan typecheck lulus, skenario utama dan kegagalan lulus di mode yang relevan, serta setiap dependensi backend yang tersisa memiliki dampak dan keputusan yang terdokumentasi. Status demo, pemeriksaan adapter dengan HTTP stub, dan hasil staging dicatat secara terpisah.

[Strategi Pengujian](TESTING_STRATEGY.md) · [Konteks proyek](project-context.md) · [Kontrak OpenAPI](apidog/wondr-merchant-api.md)

## 4. Data yang dipakai mobile

Sesi OWNER menentukan akses Home dan Onboarding. Draft pengajuan menyimpan data usaha, kode referensi, dokumen, dan persetujuan. Home membaca pembayaran QRIS sukses dengan batas hari WIB. Mode Kasir menautkan order, pembayaran, dan pergerakan stok melalui ID dari backend.

## 5. Milestone

Status 10 Des 2026: slicing M3–M7 sudah masuk kode dengan adapter real dan mock bertipe. Verifikasi yang sudah dan belum dilakukan dicatat di [Strategi Pengujian](TESTING_STRATEGY.md), dan dependensi backend di [catatan fase 2](phase-2-mobile-api.md).

Status 15 Des 2026: M8 menambahkan lupa password OWNER, pesan akun terkunci, settlement dan suara demo, serta integrasi klien Android untuk FCM. Uji push di perangkat menunggu konfigurasi Firebase dan kontrak backend.

Status 16 Des 2026 (M9 mobile): Adapter settlement, navigasi notifikasi `SETTLEMENT_SUCCESS`, dan cek rekening serta HP (ONB-13) sudah tersambung. Verifikasi galat ONB-12 dan alur settlement end-to-end di staging masih tercatat di [audit integrasi](frontend-integration-audit.md).

Status 15 Des 2026 (PRD v2.2): multi-outlet masuk cakupan. Backend mengerjakannya sebagai M9 backend; **kontrak OpenAPI terbit 16 Des 2026 dan backend dirilis ke production 17 Des 2026**, dan mobile mengerjakannya di M10. Rincian layar dan kontrak rencana ada di [handoff multi-outlet](multi-outlet-handoff.md).

Status 21 Des 2026 (PRD v2.3): stok per outlet masuk cakupan. Backend mengerjakannya sebagai M10 backend (selesai di branch `feat/stock-per-outlet`, belum dirilis), dan implementasi mobile M11 sudah tersedia. Verifikasi end-to-end menunggu staging backend M10. Rincian layar dan kontrak ada di [handoff stok per outlet](stock-per-outlet-handoff.md).

Status 22 Des 2026 (PRD v2.5): paket produk masuk cakupan. Backend mengerjakannya sebagai M12 backend (selesai dan teruji di branch `feat/bundle-produk`, belum di-merge maupun dirilis ke staging), dan mobile merencanakannya di M12. Rincian layar dan kontrak ada di [handoff paket produk](bundle-produk-handoff.md).

### M0 — Fondasi integrasi mobile `[Bersama]`

- **Tujuan** Menyediakan alur demo saat backend dikembangkan.
- **Komponen** Konfigurasi environment, HTTP client, bearer dan refresh, adapter bertipe, fixture, dan komponen UI bersama. Fondasi ini sudah tersedia.
- **Dependensi** Kontrak API dan konfigurasi Expo.
- **Definisi selesai** Lint dan typecheck lulus. Uji mock dan HTTP stub memeriksa pemilihan adapter, payload, error validasi, dan respons 204. Verifikasi koneksi staging setelah URL tersedia.

### M1 — Identitas dan onboarding `[A]`

- **Tujuan** Membawa OWNER dari registrasi hingga status pengajuan.
- **Komponen** Lengkapi status dengan linimasa, penolakan, pratinjau berkas, dan revisi yang diperlukan (ONB-01–07, ONB-09–11). Selesaikan keputusan Register real (AUTH-01/02) sebelum mengubah urutan prototipe. Cek rekening + HP langkah 1 (ONB-13) dan galat rekening pencairan (ONB-12) dikerjakan di M9.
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

### M8 — Push, pemulihan akun, settlement, dan suara `[A/B]`

- **Tujuan** Menuntaskan item sisa: push mobile, pemulihan password OWNER, serta layar demo settlement dan pengaturan suara.
- **Komponen** Daftarkan token perangkat FCM dan tangani ketukan push ke tujuan deep link yang sama dengan pusat notifikasi (NOTIF-01/02). Tambahkan alur lupa password OWNER dengan OTP 15 menit sekali pakai lewat `POST /auth/password/forgot` dan `POST /auth/password/reset`, plus pesan akun terkunci (AUTH-04/06). Sambungkan tab Settlement beranda serta `M.setl`/`M.setd` ke adapter bertipe, dan slicing `M.suara` untuk pengaturan suara notifikasi pembayaran. Settlement dan suara tetap berlabel demo sesuai BC-18.
- **Dependensi** M3 untuk pusat notifikasi dan deep link. Backend: endpoint registrasi token FCM dan format `link` notifikasi ([gap backend](backend-gaps.md)). Kontrak settlement sudah tersedia dan disambungkan di M9. Keputusan PM untuk cakupan suara (bagian 2).
- **Definisi selesai** Push diterima di perangkat build EAS dan ketukannya membuka halaman terkait, termasuk dari kondisi app tertutup. Uji OTP reset kedaluwarsa, OTP dipakai dua kali, dan login terkunci setelah 5 kali gagal. Settlement dan suara berjalan di mode mock dan tidak memblokir alur lain bila kontrak real belum ada.

### M9 — Settlement real dan rekening pencairan `[A rekening / B settlement]`

- **Tujuan** OWNER memakai rekening simulasi wondr yang valid saat mendaftar dan onboarding, lalu melihat dana QRIS yang benar-benar dicairkan backend.
- **Komponen** Ganti `TODO(BE)` di `src/services/settlements.ts` dengan `GET /settlements`, `/settlements/upcoming`, dan `/settlements/{id}`; layar Home, `settlements/index.tsx`, dan `settlements/[id].tsx` dari M8 tetap dipakai. Tampilkan status Berhasil/Gagal beserta `failureReason`, jadwal dari `scheduleWib`/`nextSettlementAt`, dan rekening dari `account` (ganti `SETTLEMENT_ACCOUNT` fixture). Sejak M9 backend (17 Des 2026) settlement sudah per outlet dan menerima `outletId`; filter outlet di mode real dikerjakan di M10. Tambahkan `SETTLEMENT_SUCCESS` ke notifikasi dan arahkan ke detail settlement. Langkah 1 pendaftaran memanggil `POST /onboarding/bank-account/check` (ONB-13): `NOT_FOUND` dan `ALREADY_LINKED` ditolak di layar, HP beda membuka alur `phone-mismatch`, HP cocok atau belum terdaftar lanjut. Onboarding memetakan galat ONB-12 ke langkah Rekening (STL-04, NOTIF-06). Rincian file dan kontrak ada di [handoff](settlement-handoff.md).
- **Dependensi** Backend M8 (sudah siap), rekening simulasi yang dibuat SUPER_ADMIN di backoffice, layar settlement M8, serta M1 dan M3 untuk alur pendaftaran dan notifikasi.
- **Definisi selesai** Uji rekening tidak terdaftar, sudah dipakai, HP beda, dan batas 429 di langkah 1. Uji submit dengan nama pemilik berbeda. Di staging, jalankan settlement manual dari backoffice lalu pastikan tab Settlement, detail, notifikasi, dan jadwal berikutnya (mis. 12.30 WIB → 14.00, setelah 20.00 → 08.00 besok) sesuai. Mode mock tetap berjalan.

### M10 — Multi-outlet dan kasir per outlet `[A outlet & rekening / B dashboard / C kasir]`

- **Tujuan** OWNER mengelola beberapa outlet dengan verifikasi OTP email, melihat angka per outlet, dan kasir bertransaksi hanya di outlet tempatnya ditempatkan (PRD v2.2).
- **Komponen** Menu **Outlet** di Akun/profil: daftar dan detail outlet (QR statis outlet, kasir, rekening termasking, riwayat perubahan), form tambah/ubah outlet dengan pemilih kota dan titik peta yang sama dengan onboarding, pemilih rekening dari `GET /outlets/eligible-accounts`, nonaktif/aktifkan outlet, dan **layar OTP perubahan outlet** (6 digit, hitung mundur 5 menit, kirim ulang, pesan konflik). Peringatan cetak ulang saat nama tampilan QRIS atau kota diubah. Pemilih outlet ("Semua outlet" + tiap outlet) di Home, mutasi, grafik 7 hari, transaksi dan laporan POS, serta Settlement, memakai `outletId`; pilihan disimpan di Zustand. QRIS statis dan Terima Pembayaran memilih outlet. Mode Kasir OWNER memilih outlet sebelum checkout. Form kasir menambah outlet penempatan dan aksi **Pindah outlet**. Tab Kasir di layar login menambah field **Kode outlet** yang diingat perangkat (OUT-01–09, CSH-04, AUTH-08, WEB-03, NOTIF-07, STL-04). Rincian layar, endpoint, dan galat ada di [handoff multi-outlet](multi-outlet-handoff.md).
- **Dependensi** Backend M9 (dirilis 17 Des 2026; kontrak di `docs/openapi.yaml` backend, perilaku nyata server di bagian "Kondisi backend" pada handoff), backfill outlet di lingkungan uji, M9 mobile (settlement real), M5–M6 (kasir dan checkout).
- **Definisi selesai** Uji OTP benar, salah, kedaluwarsa, kirim ulang melebihi batas, dan konflik 409; rekening bukan milik OWNER ditolak; angka "Semua outlet" sama dengan jumlah per outlet; kasir dengan kode outlet salah ditolak dengan pesan umum; kasir yang dipindah outlet keluar otomatis; outlet nonaktif tidak bisa membuat QR dinamis tetapi riwayatnya tetap tampil. Mode mock memuat dua outlet dengan rekening berbeda.

### M11 — Stok per outlet `[C]`

- **Tujuan** Setiap outlet mengelola stoknya sendiri: OWNER melihat dan mengubah stok per outlet, dan kasir mencatat stok masuk di outletnya (PRD v2.3).
- **Komponen** Pemilih outlet di daftar dan detail produk (bawaan outlet utama), rincian stok per outlet dan total di detail produk, `outletId` pada stok masuk/koreksi dan stok awal produk baru, filter outlet di riwayat stok dan stok menipis, badge menipis menu POS per outlet, grid mode Kasir memakai stok outlet Kasir, serta layar **Stok masuk** untuk CASHIER tanpa opsi koreksi (PRD-04–06, PRD-10, POS-01, POS-18, BC-28, BC-51). Rincian ada di [handoff stok per outlet](stock-per-outlet-handoff.md).
- **Dependensi** Backend M10 (branch `feat/stock-per-outlet`, belum dirilis), M10 mobile (pemilih outlet dan penempatan kasir), M5–M6 (katalog, stok, dan checkout).
- **Definisi selesai** Uji stok outlet A tidak berubah saat outlet B diubah; checkout di outlet tanpa stok ditolak walau outlet lain punya stok; pembatalan QRIS dan refund mengembalikan stok ke outlet order; kasir hanya bisa stok masuk di outletnya; riwayat menampilkan outlet. Mode mock menyimpan stok per outlet.

### M12 — Paket produk `[C]`

- **Tujuan** OWNER membuat dan mengelola paket produk, kasir menjualnya seperti produk biasa, dan laporan menampilkan penjualan paket tanpa titik buta (PRD v2.5).
- **Komponen** Label dan filter jenis di daftar produk; form paket (jenis dipilih hanya saat tambah, pemilih komponen satuan aktif dari outlet yang sama dengan jumlahnya, minimal 2, HPP otomatis); detail paket dengan daftar komponen dan stok turunan tanpa aksi stok; kartu paket di grid mode Kasir; struk dan detail order berkelompok; bagian Penjualan Paket dan Rincian Produk di laporan; penanganan galat `PRODUCT_USED_IN_BUNDLE`, `PRODUCT_INACTIVE`, dan `CONFLICT` (PRD-02–04, PRD-06, PRD-12, POS-01, POS-02, POS-06, POS-08, BC-54–56). Rincian ada di [handoff paket produk](bundle-produk-handoff.md).
- **Dependensi** Backend M12 (branch `feat/bundle-produk`, belum di-merge; perlu rebase ke backend `main` yang sudah memuat `outletIds`), katalog per outlet PRD v2.4 (sudah ada di mobile), M11 (stok per outlet), M5–M7 (katalog, checkout, laporan).
- **Definisi selesai** Uji stok paket mengikuti stok komponen; jual paket memotong stok komponen di outlet order dan batal/refund mengembalikannya; paket + satuan yang melebihi stok ditolak dengan nama komponen; paket tidak bisa diberi stok masuk/koreksi; nonaktif/hapus komponen paket ditolak; struk menampilkan paket dengan rinciannya; order lama tidak berubah saat paket diubah. Mode mock memuat paket contoh dengan perilaku yang sama.

## 6. Pembagian tim dan pekerjaan paralel

Usulan pembagian domain menempatkan identitas dan onboarding pada track A, pembayaran dan notifikasi pada B, serta POS pada C. Setelah M0, ketiga track dapat melakukan slicing dengan fixture secara paralel. Saat hanya ada dua developer, A dan B dapat digabung. Jumlah developer dan penanggung jawab aktual mengikuti tim.

## 7. Urutan eksekusi

Mulai dengan regresi M0. Lanjutkan M1, M2, dan M4 dengan fixture yang sesuai. Hubungkan M3 setelah tujuan navigasi M2 tersedia. Untuk POS, kerjakan M4 → M5 → M6 → M7. Kerjakan M8 setelah M3 dan saat dependensi backend serta keputusan PM tersedia. Kerjakan M9 setelah layar settlement M8 serta M1 (pendaftaran dan onboarding). Kerjakan M10 setelah M9 dan setelah kontrak multi-outlet backend tersedia; login kasir dengan kode outlet dirilis bersamaan dengan backend. Kerjakan M11 setelah M10 dan rilis bersamaan dengan backend M10, karena arti `stockCurrent` berubah. Kerjakan M12 setelah backend M12 di-merge dan tersedia di staging; kontraknya aditif sehingga build lama tetap jalan. Uji integrasi setiap milestone di staging saat dependensinya tersedia dan rekam gap di [catatan fase 2](phase-2-mobile-api.md).
