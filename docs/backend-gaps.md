# Kebutuhan dari Backend dan PM

Status setelah integrasi frontend M10, 17 Desember 2026. Acuan kontrak ada di [ekspor Apidog](apidog/README.md). Status implementasi dan hasil pengujian ada di [audit mobile](mobile-implementation-audit.md). Temuan khusus analitik ada di [Kebutuhan Backend untuk Dashboard Analytics Mobile](dashboard-analytics-backend-gaps.md).

## Kontrak dan perilaku backend yang masih terbuka

| Alur | Gap yang perlu ditutup |
| --- | --- |
| OCR dan deteksi foto buram (ONB-08) | Tetapkan sumber hasil OCR dan deteksi buram serta format hasil yang dapat dibaca verifikator. |
| Notifikasi settlement OWNER | Mobile mengasumsikan tipe `SETTLEMENT_SUCCESS` dan `SETTLEMENT_FAILED` (gagal, akan dicoba ulang). Payload FCM `data` memuat `type`, `recipientUserId`, `notificationId`, dan `link` berformat `/settlements/{id}`. Konfirmasi nama tipe gagal dan bentuk `link` dengan backend. |
| Push Android (NOTIF-02) | Kontrak perangkat dan payload FCM sudah tersedia. Verifikasi registrasi, logout, rotasi token, dan navigasi pada APK staging dengan Firebase dan migrasi perangkat aktif. |
| QRIS nominal CASHIER | Sediakan kontrak untuk membuat QRIS dari nominal saja dengan outlet dari sesi CASHIER. `POST /qris/dynamic` saat ini khusus OWNER dan `POST /pos/orders/checkout/qris` mewajibkan minimal satu produk. |
| Ringkasan Kasir | Sediakan agregat `Hari ini` per outlet yang dapat diakses CASHIER. Untuk tampilan `Dibuat saya` pada OWNER, tetapkan atribut pembuat order dan QR dinamis yang dapat dipakai untuk filter. |
| Akun kasir (AUTH-05/06) | Tetapkan cara mengirim sufiks username 3–15 karakter jika OWNER tetap wajib mengisinya. Konfirmasi apakah reset password juga membuka lockout. Jika tidak, tetapkan aksi buka kunci. |
| Stok per outlet (PRD v2.3: BC-51, PRD-10, POS-18) | Siap di backend M10 tetapi belum dirilis (branch `feat/stock-per-outlet`): stok per outlet, `outletId` di endpoint produk dan stok, kasir boleh stok masuk (IN) di outletnya, tanpa transfer antaroutlet. ADJUSTMENT memakai selisih bertanda (`quantity` negatif untuk mengurangi). Implementasi mobile M11 tersedia dan menunggu uji staging; lihat [handoff stok per outlet](stock-per-outlet-handoff.md). |
| Batas diskon kasir (POS-09) | Simpan `maxDiscountPercent` per kasir, tolak checkout di atas batas, dan kirim total diskon per kasir di laporan. Batas bawaan 100%, jadi ini hanya diperlukan untuk batas yang lebih rendah per kasir; tanpa backend, batas itu bisa dilewati lewat API. Lihat [handoff batas diskon](batas-diskon-kasir-handoff.md). |
| Pencarian transaksi (T5) dan pengaduan | Terima `amount` dan `reference` di `GET /payments`, dan sediakan `/support/tickets`. [Handoff](bantuan-pengaduan-handoff.md) |
| Struk CASHIER (POS-06) | Jamin nama merchant dan alamat outlet saat transaksi di respons yang dapat diakses CASHIER. Gambar dan PDF dibuat di aplikasi, jadi `application/pdf` pada endpoint struk di OpenAPI bisa dihapus bila tidak dikerjakan. |
| Shift kasir | Sediakan `/pos/shifts`. PRD menaruhnya di luar cakupan, jadi tunggu persetujuan PM. [Handoff](shift-kasir-handoff.md) |
| Analytics produk | Sediakan `POST /telemetry/events` untuk event pemakaian aplikasi tanpa data pribadi. [Handoff](product-analytics-handoff.md) |

## Keputusan PM yang masih terbuka

| Alur | Keputusan yang dibutuhkan |
| --- | --- |
| Register dan onboarding (AUTH-01/02, ONB-01) | Sahkan urutan dan copy untuk membuat akun, verifikasi email, dan login. Putuskan apakah pengguna perlu bisa mengganti email setelah akun dibuat. Sahkan urutan onboarding serta cakupan EDC, badan usaha, skala tahunan, tahun berdiri, referral, dan SKU/surat keterangan dari prototipe. |
| Persetujuan onboarding (BC-11) | Tarif MDR sudah tampil; tautan S&K menunggu URL naskah (`EXPO_PUBLIC_TERMS_URL` dan `EXPO_PUBLIC_TERMS_VERSION`). Sediakan teks serta versi resmi Syarat & Ketentuan dan persetujuan pengolahan data. Sepakati dengan backend versi persetujuan yang berlaku saat pengajuan dikirim ulang. |
| Wilayah onboarding | Putuskan apakah provinsi, kecamatan, dan kelurahan perlu dipilih dari master data. Jika diperlukan, tetapkan sumber datanya. |
| Detail pembayaran dan suara | Putuskan apakah nama dan aplikasi pembayar perlu tersedia di mutasi real serta cakupan notifikasi suara di luar demo. |
| Analytics produk | Sahkan metrik, dasar persetujuan pengguna, masa simpan, dan teks kebijakan privasi bersama legal. |
| Dukungan pemilik | Tetapkan tautan pusat bantuan dan kontak Merchant Care. |
| Dukungan pemilik | Tetapkan tautan pusat bantuan. Sahkan kontak Merchant Care yang sudah tampil (1500146, merchantcare@bni.co.id; sumber di `src/lib/merchant-care.ts`) juga melayani wondr Merchant. |

## Verifikasi staging yang masih tertunda

- Siapkan akun OWNER dan CASHIER khusus uji, kotak masuk OTP, pengajuan DRAFT dan NEED_REVISION, outlet yang sudah dibackfill, serta rekening simulasi aktif dan nonaktif.
- Verifikasi registrasi, pemulihan password, dan OTP outlet, termasuk kode kedaluwarsa dan batas kirim ulang. Uji perpindahan kasir, pencabutan sesi, dan pengajuan KYC/KYB hingga pencairan per outlet.
- Gunakan simulator dan backoffice untuk menguji pembayaran yang lunas lintas tengah malam WIB, urutan mutasi antarhalaman, waktu menuju tampilan Lunas, notifikasi OWNER setelah pembayaran QRIS statis, serta settlement berhasil dan gagal yang dicoba ulang.
