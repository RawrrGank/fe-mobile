# Integrasi API mobile fase 2

Salin `.env.example` ke `.env` untuk menjalankan demo dengan `EXPO_PUBLIC_USE_MOCK=true`.
Untuk memakai backend, isi `EXPO_PUBLIC_API_BASE_URL` dengan URL lengkap termasuk prefix API yang berlaku, lalu set `EXPO_PUBLIC_USE_MOCK=false` dan muat ulang aplikasi. Jika Metro masih memakai konfigurasi lama, mulai ulang dengan `npm run start`.

## Alur dan endpoint

- **Home** memakai `GET /payments` untuk ringkasan transaksi QRIS sukses hari ini dalam WIB dan lima transaksi terakhir, `GET /notifications?unreadOnly=true` untuk jumlah yang belum dibaca, serta `GET /pos/status` untuk menentukan visibilitas kartu POS.
- **QRIS dan mutasi (M2)** memakai `GET /qris/static`, `POST /qris/dynamic`, serta daftar, detail, inquiry, dan pembatalan di `/payments`. QR dibuat lokal dari `qrString` dan QR statis diekspor sebagai SVG. Mutasi menampilkan transaksi sukses secara bawaan, dapat difilter berdasarkan sumber, status, atau periode WIB, dan dimuat per halaman. Mode demo memakai QR yang tidak terhubung ke jaringan pembayaran serta simulasi lunas dalam memori.
- **Verifikasi M2 di staging** perlu mencakup ketersediaan QR untuk merchant terverifikasi, urutan terbaru lintas halaman, batas WIB pada pukul 00.00, pembayaran sukses/kedaluwarsa, serta respons inquiry dan pembatalan. Uji juga unduh dan bagikan pada perangkat iOS dan Android.
- **Notifikasi, akun, dan analitik (M3)** memakai `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/read-all`, `GET /auth/me`, `PATCH /auth/me/password`, `POST /auth/logout-all`, `GET /merchant`, dan `GET /analytics/revenue` untuk grafik uang masuk tujuh hari WIB. Estimasi MDR di detail transaksi dibaca dari `mdr` pada detail pembayaran.
- **Aktivasi dan menu POS (M4)** memakai `GET /pos/status`, `POST /pos/activate`, dan `POST /pos/deactivate`. Penonaktifan yang ditolak (409) menampilkan pesan backend.
- **Katalog, stok, dan kasir (M5)** memakai `/pos/categories`, `/pos/products` (cari, filter, paginasi 20, status, foto ≤2 MB), `/pos/products/{id}/stock` dan riwayatnya, `/pos/stock/low` (lihat perubahan M11 di bawah), serta `/pos/cashiers` (buat, ubah nama, reset password, status, riwayat login). Password awal kasir hanya ditampilkan sekali.
- **Mode Kasir (M6)** memakai `POST /auth/cashier/login`, `POST /pos/cart/validate`, checkout tunai/QRIS, `GET /pos/orders`, detail, `cancel`, `reopen`, dan `receipt`. Cek status memanggil inquiry pembayaran dari `payment.paymentId`. Struk dibagikan sebagai teks lewat menu bagikan perangkat.
- **Refund dan laporan (M7)** memakai `POST /pos/orders/{id}/refund`, `GET /pos/reports/sales`, dan `GET /pos/reports/cashiers` dengan rentang tanggal WIB.
- **Onboarding** memakai `GET /reference/business-types` dan `GET /reference/cities` untuk pilihan kategori dan kota. Aplikasi menyimpan field yang sudah terpetakan lewat `PUT /onboarding/application` per langkah dan mengunggah dokumen lewat `POST /onboarding/application/documents`. Ringkasan memakai `GET /onboarding/application/summary` dan pengajuan lengkap dikirim lewat `POST /onboarding/application/submit`. Nomor rekening pencairan diperiksa ulang oleh backend saat menyimpan dan mengirim pengajuan. Layar status memakai `GET /onboarding/application`. Layar revisi mengunggah pengganti lewat endpoint unggah yang sama, memeriksa kelengkapan, lalu mengirim ulang.
- **Register** memanggil `POST /onboarding/bank-account/check` tanpa token pada langkah pertama. Rekening yang aktif dan belum terhubung bisa diteruskan jika HP cocok atau rekening belum memiliki data HP. Mode API membuat akun via `POST /auth/register`, lalu memakai `POST /auth/otp/verify` dan `POST /auth/otp/resend` untuk OTP email. Pemilik masuk setelah email terverifikasi. Mode demo mengikuti urutan prototipe dan memakai data simulasi untuk cek HP, OTP, dan KYC.
- **Sesi OWNER** memakai `POST /auth/login`, `POST /auth/refresh`, dan `POST /auth/logout` untuk akses ke Home dan Onboarding. Request terproteksi membawa bearer token dan dicoba ulang sekali setelah refresh saat mendapat 401.

## Integrasi M9 dan tindak lanjut

- Settlement OWNER memakai `GET /settlements?page&size&status`, `GET /settlements/upcoming`, dan `GET /settlements/{id}`. Tab Home memakai settlement berhasil terbaru untuk nominal utama dan tetap menampilkan settlement gagal dalam riwayat. Notifikasi `SETTLEMENT_SUCCESS` dan detail pembayaran menautkan ke rincian settlement.
- Registrasi memanggil `POST /onboarding/bank-account/check` tanpa bearer, menangani hasil rekening dan kecocokan HP serta `Retry-After`. Mode API membuat akun dengan password, memverifikasi email, lalu meminta login. `ACCOUNT_NOT_VERIFIED` membuka kembali layar OTP. Jalur perubahan HP hanya simulasi dan memakai isian manual pada mode API.
- Pengajuan menyimpan bagian pemilik/rekening, usaha, alamat/koordinat dan dokumen ke draft. Ringkasan menautkan kekurangan dari `GET /onboarding/application/summary` ke bagian yang bisa diperbaiki. Upload menggunakan multipart dan pratinjau mengambil URL baru lewat endpoint `signed-url`. Resubmit mendasarkan bagian yang bisa diedit pada `revisionFields` dan status dokumen.
- Mutasi memakai filter status dan periode WIB. QRIS nominal dan checkout membaca `GET /reference/nominal-limits`; batas bawaan mengikuti nilai default API saat referensi tidak tersedia, dengan backend sebagai validasi akhir.

## Integrasi M11

- Daftar dan detail produk OWNER mengirim `outletId` outlet acuan. `stockCurrent` berisi stok outlet tersebut. Detail menampilkan `stockTotal` dan `outletStocks`. Stok awal dan perubahan stok mengirim outlet tujuan dalam body.
- Riwayat tanpa `outletId` memuat pergerakan semua outlet, termasuk catatan lama tanpa atribusi. Stok menipis tanpa `outletId` memuat baris per produk per outlet aktif.
- CASHIER membaca stok, riwayat, dan stok menipis lewat sesi penempatan, serta mengirim perubahan tipe `IN`. OWNER di Mode Kasir memakai outlet transaksi yang sama untuk katalog, validasi, dan checkout.
- Uji API produksi memerlukan backend M10. Arti `stockCurrent` berubah setelah migrasi. Lihat [handoff stok per outlet](stock-per-outlet-handoff.md).

Lihat [audit integrasi](frontend-integration-audit.md) untuk hasil pengujian dan [kebutuhan Backend dan PM](backend-gaps.md) untuk keputusan yang masih terbuka.
