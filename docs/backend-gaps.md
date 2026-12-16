# Kebutuhan dari Backend dan PM

Daftar hal yang belum tersedia atau belum disepakati untuk integrasi mobile. Disusun dari penanda `TODO(BE)` dan `TODO(PM)` di kode serta [catatan fase 2](phase-2-mobile-api.md). Kontrak acuan ada di [OpenAPI](apidog/wondr-merchant-api.md).

## 1. Endpoint atau data yang belum ada di kontrak

| # | Area | Yang belum ada | Dampak di app |
| --- | --- | --- | --- |
| 1 | Register | OCR KTP, liveness/face match. Cek rekening + kecocokan HP **sudah tersedia** (`POST /onboarding/bank-account/check`, ONB-13) tapi belum disambungkan (M9) | Register sungguhan belum bisa selesai; UI jalan dengan mock |
| 2 | Push notification (NOTIF-02) | Endpoint registrasi dan pencabutan asosiasi token FCM saat sesi berakhir | Integrasi Android siap dikonfigurasi setelah kontrak disepakati. Status Lunas dicek ulang tiap 3 detik selama layar terbuka |
| 3 | Settlement | ~~Daftar/detail settlement dan jadwalnya~~ — **sudah tersedia di backend** (`GET /settlements`, `/settlements/upcoming`, `/settlements/{id}`, PRD v2.1 §3.14); adapter real belum disambungkan (M9, lihat [handoff](settlement-handoff.md)) | Riwayat, detail, dan jadwal hanya tersedia di mode mock sampai M9 |
| 4 | Mutasi dan beranda | Nama pembayar dan aplikasi pembayar di `PaymentListItem`. ~~Outlet~~ — **sudah ada di kontrak M9** (`outlet { id, code, name }`, 16 Des 2026; implementasi backend menyusul) | Mode real menampilkan data pembayar generik |
| 5 | Onboarding, alamat | Master provinsi, kecamatan, kelurahan (backend hanya punya kota) dan alamat KTP terverifikasi | Wilayah memakai daftar lokal; isi otomatis alamat KTP hanya di demo |
| 6 | Onboarding, dokumen | Tipe dokumen pendukung di `DocumentType` | Dokumen pendukung belum bisa diunggah |
| 7 | Onboarding, draft | Penyimpanan per langkah dan pemulihan draft | Data baru disimpan saat ringkasan dikirim |
| 8 | Riwayat order POS | Filter `GET /pos/orders` untuk order yang dibuat OWNER di Mode Kasir, serta atribusi pembuat untuk order POS dan QR nominal atau agregat QR lunas milik akun yang login | Pemilik tidak bisa memfilter order buatannya sendiri. Kartu **Dibuat saya** di mode real belum bisa menghitung total rupiah dan jumlah QR lunas untuk Pemilik |
| 9 | Analitik | Parameter rentang tanggal di `GET /analytics/revenue` | Grafik mengambil 7 hari terakhir dari `daily` |
| 10 | Struk | Format gambar/PDF struk lewat header `Accept` | Struk dibagikan sebagai teks |
| 11 | Kasir, QR nominal | Akses CASHIER ke `POST /qris/dynamic`, yang saat ini didokumentasikan untuk OWNER. Catat pembuat dan outlet QR di backend | Kasir hanya bisa membuat QR nominal di mode demo. Di mode real, Kasir bisa membuat QR lewat checkout Katalog |
| 12 | Kasir, ringkasan Hari ini | Agregat total rupiah dan jumlah transaksi berhasil per hari WIB untuk outlet kasir yang login. Sediakan agregat tanpa memperluas akses ke detail transaksi kasir lain | Kartu **Hari ini** menghitung transaksi POS yang dapat diakses akun. Untuk Kasir, `GET /pos/orders` hanya mengembalikan order miliknya |

## 2. Perlu dikonfirmasi atau disepakati

| # | Area | Pertanyaan |
| --- | --- | --- |
| 1 | Register, urutan | Kontrak meminta password sebelum OTP, prototipe meminta OTP dulu. Urutan mana yang dipakai, apa aturan password-nya, dan bagaimana menangani akun pending atau email terdaftar yang OTP-nya belum diverifikasi? |
| 2 | Onboarding, field wajib | Mapping QRIS/EDC, skala usaha, bentuk usaha, tahun berdiri, referral, dan master omzet |
| 3 | Onboarding, revisi | Format `revisionFields`. Apakah unggah dokumen bertipe sama otomatis mengganti yang lama, atau perlu DELETE dulu? |
| 4 | Referensi | `GET /reference/business-types` dan `/reference/cities` memakai bearer atau publik? Kontrak menulis `security: []`, deskripsinya menyebut 401. |
| 5 | Notifikasi | Konfirmasi format payload push dan field `link`. App membaca `/payments/{id}` dan `/pos/products/{id}`. Lihat usulan payload Android di [panduan testing](eas-testing.md). |
| 6 | Analitik | Panjang `daily` (7 atau 30 hari) dan apakah batas harinya WIB |
| 7 | Stok | `quantity` untuk ADJUSTMENT itu selisih (yang dikirim app) atau stok akhir? |
| 8 | Akun kasir | PRD AUTH-05 menyebut bagian nama username 3–15 karakter, API hanya menerima `name` maksimal 50 karakter |
| 9 | Laporan | Apakah `grossProfit` sudah dikurangi diskon dan refund? |
| 10 | Struk | Apakah CASHIER boleh memanggil `GET /merchant` untuk nama merchant di struk? |
| 11 | Mutasi | Apakah `GET /payments` pasti urut terbaru di semua halaman? |
| 12 | Lingkungan | URL staging untuk `EXPO_PUBLIC_API_BASE_URL` |

## 3. Keputusan PM

- Tautan pusat bantuan dan kontak Merchant Care.
- Cakupan notifikasi suara (lihat [rencana implementasi](IMPLEMENTATION_PLAN.md) bagian 2). Settlement simulasi sudah diputuskan (PRD v2.1 §3.14). Multi-outlet sudah diputuskan (PRD v2.2 §3.15); gap no. 4 (outlet di `PaymentListItem`) dan no. 12 (agregat per outlet kasir) direncanakan tertutup oleh M9 backend, lihat [handoff multi-outlet](multi-outlet-handoff.md).
- Verifikasi pengiriman OTP pemulihan password OWNER (AUTH-04) di staging.
