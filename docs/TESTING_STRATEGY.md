# Strategi Pengujian Mobile Wondr Merchant

> Pembaruan M9 dan hasil regresi terakhir dicatat di [audit integrasi](frontend-integration-audit.md).

## Lapisan verifikasi

| Lapisan | Cara menjalankan | Hasil yang diperiksa |
| --- | --- | --- |
| Statis | `npm run lint` dan `npm run typecheck` | Lint bersih serta interface dan pemanggil adapter mock dan real lolos pemeriksaan tipe. |
| Service mock | Jalankan service dengan `EXPO_PUBLIC_USE_MOCK=true` | Fixture, validasi, status pengajuan, dan error dapat diuji selama backend belum tersedia. |
| Adapter real dengan HTTP stub | Jalankan pilihan adapter real dengan respons HTTP lokal yang dikendalikan | Method, path, query, payload, bearer, respons 204, envelope, dan format error. |
| UI dan staging | Jalankan `npm run start` dengan konfigurasi mode yang sesuai. Uji di Android dan iOS | Navigasi, pesan error, retry, unggahan dari perangkat, dan perilaku terhadap backend staging. |

Gunakan akun dan dokumen uji. Catat status HTTP, kode error, dan request ID bila tersedia tanpa menyalin bearer token, OTP, NIK, atau nomor rekening utuh.

## Skenario dan hasil yang diharapkan

### Home

- Muat akun dengan pembayaran sukses hari ini, riwayat lama, atau tanpa transaksi. Ringkasan menghitung transaksi QRIS sukses hari ini dan daftar menampilkan maksimal lima transaksi terbaru.
- Uji data lebih dari satu halaman dan transaksi di sekitar pukul 00.00 WIB, termasuk saat perangkat memakai zona waktu lain. Nominal, jumlah, dan tanggal ringkasan memakai hari WIB yang sama dalam mode real.
- Ubah jumlah notifikasi dan status POS. Badge dan kartu mengikuti respons. Simulasikan error saat load dan pull-to-refresh. Pesan gagal muncul dan data yang belum termuat tidak ditampilkan sebagai nominal nol.

### Onboarding

- Pilih kategori dan kota. Pastikan draft mengirim kode referensi. Simulasikan kegagalan endpoint referensi dan pastikan pengguna tidak dapat melanjutkan dengan kode real yang kosong.
- Simpan pengajuan dan unggah foto. Uji JPG, PNG, dan PDF di lapisan service sesuai kontrak upload, serta ukuran di atas 5 MB dan MIME yang tidak didukung. Uji pemilihan dan unggah foto di perangkat sesuai tipe yang didukung UI.
- Kembalikan ringkasan belum lengkap. Rincian kekurangan tampil dan submit tidak dipanggil. Dengan ringkasan lengkap, kirim pengajuan dan cek status.
- Simulasikan permintaan revisi foto usaha. Unggah foto baru, cek penggantian, kirim ulang dengan persetujuan sebelumnya, lalu simulasikan persetujuan sampai Home. Di staging, verifikasi juga kasus revisi yang tidak didukung dan percobaan ulang setelah upload sebagian.
- Ulangi demo dari awal setelah reset. Draft baru tidak membawa foto atau status dari pengajuan sebelumnya.

### Register dan sesi OWNER

- Jalankan Register mock melalui jalur HP cocok dan jalur perbaikan HP. Uji input tidak valid, OTP selain enam digit di lapisan service, batas kirim ulang, email atau HP duplikat, serta password sesuai validasi layar. Jalur berhasil berlanjut ke Onboarding.
- Dengan HTTP stub, periksa payload `/auth/register`, nilai `purpose: REGISTRATION`, respons OTP 204, dan penanganan error validasi, duplikasi, serta rate limit. Uji pengiriman dan pemulihan OTP di staging setelah alur Register real disepakati.
- Uji login OWNER aktif dan OWNER yang masih onboarding. Simulasikan 401 pada request terproteksi, refresh berhasil dan gagal, serta logout. Jika refresh berhasil, request dicoba ulang satu kali dengan token baru.

## Bukti verifikasi

Pada pekerjaan integrasi sebelumnya, lint dan typecheck lulus. Smoke test service mock mencakup Register, Home, dan Onboarding hingga revisi dan reset. Pemeriksaan adapter dengan HTTP stub mencakup payload, bearer, respons 204, format error, dan paginasi WIB. Pengujian UI di perangkat dan end-to-end di staging masih tertunda. Gunakan skenario di atas sebagai daftar eksekusi dan catat hasil aktual per mode.

Untuk M3–M7 (10 Des 2026), lint dan typecheck lulus dan bundel web untuk semua route berhasil dibuat. Smoke test service mock lulus 66 pemeriksaan: baca satu/semua notifikasi, grafik tujuh hari, ubah password, blokir fitur saat POS nonaktif, kategori duplikat dan berisi produk, pencarian SKU, stok negatif dan catatan koreksi, notifikasi stok menipis, login kasir nonaktif dan wajib ganti password, checkout tunai dengan kembalian dan diskon, reservasi stok terakhir oleh QRIS pending, QRIS Rp0 ditolak, buka ulang dan batal order, kasir hanya melihat order sendiri, refund ganda dan di luar tujuh hari ditolak, pemulihan stok setelah refund, laporan mencatat refund pada tanggal refund, serta penonaktifan POS yang ditolak saat ada order pending. Adapter real untuk endpoint M3–M7 belum diuji dengan HTTP stub. Pengujian UI di perangkat (termasuk tablet, bagikan struk, dan unggah foto produk) dan staging masih tertunda.

[Rencana Implementasi](IMPLEMENTATION_PLAN.md) · [Catatan integrasi fase 2](phase-2-mobile-api.md)

## Skenario untuk backlog slicing

Skenario berikut direncanakan untuk layar yang belum masuk kode atau belum lengkap. Jalankan skenario navigasi dan state layar dengan fixture setelah setiap paket selesai. Jalankan skenario yang bergantung pada status server, role, notifikasi, dan stok di staging ketika backend tersedia.

| Paket | Skenario dan hasil yang diharapkan |
| --- | --- |
| Login dan Onboarding | Lupa password membuka alur reset yang disepakati. Akun terkunci menampilkan penanganan yang sesuai. Linimasa menampilkan urutan status, revisi hanya membuka field/berkas yang ditandai, dan penolakan menampilkan alasan. Pratinjau memakai akses dokumen milik pengguna dan menangani URL kedaluwarsa. |
| QRIS dan mutasi | FAB membuka QRIS statis dan alur nominal manual. Unduh/bagikan dapat digunakan di perangkat. Uji nominal di bawah Rp1, Rp1, Rp10 juta, dan di atas batas; hitung mundur 15 menit; pembayaran sukses, kedaluwarsa, dan batal. Callback valid mengubah layar menjadi Lunas dalam ≤3 detik di staging. Mutasi default berisi SUCCESS, filter tanggal/sumber/status dan paginasi berfungsi, dan detail menampilkan referensi yang tepat. QRIS manual dan statis tidak membuat order POS atau mengubah stok. |
| Notifikasi, akun, dan analitik | Badge sinkron setelah baca satu/semua. Ketuk notifikasi membuka tujuan terkait, termasuk saat aplikasi dibuka dari kondisi tertutup. Profil dan ubah password mengikuti role. Grafik mobile menampilkan tujuh hari WIB dan hanya menghitung pembayaran yang ditetapkan PRD. |
| Aktivasi dan akses POS | OWNER dengan POS nonaktif melihat kartu aktivasi. Setelah konfirmasi, menu muncul tanpa login ulang. Uji akses langsung ke route tanpa POS aktif, merchant SUSPENDED, dan CASHIER yang mencoba route OWNER. Penonaktifan dengan order pending ditolak. Setelah berhasil, sesi kasir dicabut dan data produk/transaksi tetap tersedia saat POS diaktifkan kembali. |
| Katalog, stok, dan akun kasir | Uji pencarian nama/SKU, filter, paginasi, kategori duplikat, dan penghapusan kategori berisi produk. Produk nonaktif hilang dari grid kasir dan tetap ada di transaksi lama. Koreksi stok memerlukan catatan, stok tidak negatif, dan histori menampilkan pelaku serta stok sebelum/sesudah. Akun kasir nonaktif tidak bisa login. Password awal atau hasil reset wajib diganti sebelum kasir bertransaksi. |
| Stok per outlet (M11, PRD v2.3) | Ganti outlet di daftar dan detail produk mengubah angka stok, dan total sama dengan jumlah stok per outlet. Stok masuk/koreksi di outlet B tidak mengubah outlet A. Checkout di outlet tanpa stok ditolak walau outlet lain punya stok. Pembatalan QRIS dan refund mengembalikan stok ke outlet order. Kasir hanya melihat stok outletnya, bisa stok masuk, dan tidak bisa koreksi (403). Riwayat menampilkan outlet; data lama tanpa outlet tampil "-". |
| Paket produk (M12, PRD v2.5) | Stok paket di daftar, detail, dan grid Kasir sama dengan `FLOOR(MIN(stok komponen ÷ qty))`. Jual paket memotong stok komponen hanya di outlet order; batal QRIS, kedaluwarsa, dan refund mengembalikannya. Paket + produk satuan yang sama melebihi stok ditolak dengan nama komponen. Paket tidak muncul di stok menipis dan Stok masuk kasir. Struk menampilkan paket satu baris dengan komponen di bawahnya. Nonaktif/hapus komponen paket ditolak (409 `PRODUCT_USED_IN_BUNDLE`). Laporan: satuan + via paket = total terjual. Rincian di [handoff paket produk](bundle-produk-handoff.md). |
| Mode Kasir | Uji produk habis, perubahan harga/status/stok sebelum checkout, serta dua perangkat berebut stok terakhir. Checkout yang ditolak mempertahankan keranjang. Tunai menampilkan kembalian dan struk. QRIS pending bisa dibuka kembali dengan sisa waktu setelah logout atau aplikasi ditutup. Pembatalan dan kedaluwarsa melepas reservasi sesuai status backend. CASHIER hanya bisa mengakses order sendiri. Uji layout pada ponsel dan tablet. |
| Riwayat POS, refund, dan laporan | Filter riwayat OWNER berdasarkan kasir, tanggal, metode, dan status. Detail mempertahankan harga saat transaksi. Uji refund penuh dengan alasan, batas tujuh hari kalender WIB, dan penolakan akses CASHIER. Stok kembali dan pembayaran QRIS tetap SUCCESS. Laporan mencatat refund pada tanggal refund, memisahkan QRIS non-POS, dan merekonsiliasi penjualan kotor, diskon, dan penjualan bersih. |

Gunakan [PRD v2.5](<PRD - wondr Merchant.md>) sebagai acuan hasil yang diharapkan dan [prototipe HTML](<wondr merchant prototipe.html>) untuk membandingkan layout serta transisi pada alur yang sepadan. Untuk layar yang belum ada di prototipe, gunakan komponen mobile yang sudah ada dan periksa state sukses, kosong, loading, dan gagal. Skenario penerimaan multi-outlet mengikuti [handoff M10](multi-outlet-handoff.md). Cakupan pengaturan suara mengikuti keputusan PM. Daftar/detail settlement (STL-04), notifikasi `SETTLEMENT_SUCCESS`, galat rekening ONB-12, dan cek rekening + HP pendaftaran (ONB-13) masuk pengujian penerimaan sesuai kriteria selesai di [handoff settlement](settlement-handoff.md).

## Verifikasi M8

- Smoke test mock mencakup kunci setelah lima login salah, pembukaan setelah 15 menit, OTP salah, kedaluwarsa di menit ke-15, penolakan OTP yang telah digunakan, dan login dengan password baru. Verifikasi settlement mencakup jadwal WIB, filter outlet, dan rekonsiliasi nominal terhadap transaksi. Simulasi suara memeriksa filter outlet dan pilihan nominal.
- HTTP stub memeriksa path, payload, dan respons 204 tanpa bearer untuk kedua endpoint pemulihan password. Pengujian adapter settlement mode real mengikuti [audit integrasi M9](frontend-integration-audit.md).
- Stub Android memeriksa registrasi dan rotasi token, ketukan cold start yang menunggu login, penandaan dibaca, serta penolakan tujuan untuk akun lain.
- Pengiriman email dan push FCM, ketukan push dari kondisi aplikasi tertutup, serta audio di perangkat perlu diuji dengan [APK preview](eas-testing.md).

Untuk suara pembayaran real saat aplikasi terbuka, HTTP stub memeriksa QRIS sukses Pemilik dan Kasir, pembayaran tunai yang dilewati, pembayaran sukses terlambat, halaman lanjutan, retry, pencegahan suara ganda, dan penghentian polling saat aplikasi masuk latar belakang. Uji urutan mutasi dan suara setelah pembayaran QRIS berhasil di staging pada perangkat Android.

## Verifikasi M11

- Smoke test service mock mencakup stok awal outlet pilihan, saldo per outlet dan total, outlet baru dan nonaktif, stok masuk dan koreksi, notifikasi stok menipis, izin kasir, serta riwayat dengan outlet dan pelaku.
- Checkout mock menolak penjualan di outlet tanpa stok. Reservasi, pembatalan, kedaluwarsa, pembayaran QRIS, penjualan tunai, dan refund diuji terhadap saldo atau stok tersedia di outlet pesanan.
- HTTP stub memeriksa URL daftar/detail, riwayat terpaginasikan, stok menipis, bearer, serta payload stok awal dan stok masuk. Uji UI di perangkat dan end-to-end di staging backend M10 masih tertunda.
