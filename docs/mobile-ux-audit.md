# Audit UX mobile wondr Merchant

## Ringkasan

Pemilik kehilangan akses ke QR dinamis yang masih menunggu ketika meninggalkan layar. Calon merchant bisa kehilangan isian atau buntu setelah akun dibuat. Saat checkout tunai, angka yang diketik bisa tersambung ke total yang sudah terisi dan menghasilkan kembalian salah. Ketiganya menjadi prioritas karena mengganggu pembayaran, pendaftaran, atau pelayanan pelanggan.

Login memberi validasi di dekat kolom. QR order POS yang menunggu dapat dibuka lagi dari Riwayat. Kedua pola ini bisa dipakai untuk memperbaiki alur lain.

## Cakupan dan hasil uji

- **16 Desember 2026 · perangkat.** Android 15 pada emulator Pixel 4 (1080 × 2280, sekitar 393 × 829 dp), Expo Go 58, bundel produksi, mode mock. Huruf 1,0× dan sebagian layar 1,5×. Hasil perangkat di bawah berasal dari sesi ini. Bundel mendahului perubahan foto produk dan integrasi M10.
- **18 Desember 2026 · telaah.** Inventaris rute terkini, kandidat temuan dari kode, perhitungan kontras, pencarian panduan UX, dan pencocokan PRD v2.2 dengan ekspor Apidog. Uji emulator tidak diulang. Tinjau, status, dan revisi pada sesi sebelumnya dibuka lewat deep link tanpa data pengajuan. Uji browser M10 tersedia pada audit implementasi terpisah. [Audit implementasi M10](mobile-implementation-audit.md#pemeriksaan-ulang-untuk-m10--17-desember-2026)
- **Cakupan yang masih terbuka.** iOS, tablet, TalkBack, perangkat Android fisik, backend asli, callback pembayaran, audio dan FCM. Uji foto sampai pengajuan diterima, pemulihan akun lengkap, refund selesai, dan perilaku M10 pada perangkat masih terbuka. Hasil mock tidak mewakili jaminan produksi.
- **Pemeriksaan repo 18 Desember.** `npx expo lint` (dengan `EXPO_NO_DOTENV=1 EXPO_OFFLINE=1`) dan `npx tsc --noEmit` lulus, masing-masing dengan kode keluar 0.

## Inventaris layar

Rating berlaku pada kondisi yang disebut di kolom bukti. **Baik** berarti jalur yang diamati berfungsi dan dapat dipahami. **Perlu perbaikan** menandai friksi dengan jalan lanjut. **Menghambat alur** menandai tugas yang terhenti, data hilang, atau tindakan berisiko salah pada skenario yang diuji. **Belum terverifikasi** berarti pemeriksaan hanya dari kode atau belum mencapai kondisi representatif.

| Layar | Peran dan jalur masuk | Rating | Bukti, hal yang baik, dan batas uji |
| --- | --- | --- | --- |
| `/` · Splash | Semua · buka aplikasi | Belum terverifikasi | Terlewati otomatis dalam sesi perangkat. Kode punya pengantar singkat dan transisi otomatis ke Login. |
| `/login` | Semua · Splash | Perlu perbaikan | Perangkat: galat per kolom jelas, termasuk alur password salah dan POS nonaktif. Form menyesuaikan keyboard dan diperiksa pada huruf 1,5×. Area fokus (T-10) dan kode outlet M10 perlu diperiksa pada perangkat. |
| `/forgot-password` | Pemilik · Login | Belum terverifikasi | Perangkat: langkah email memberi titik awal yang jelas. OTP, kirim ulang, dan reset belum diselesaikan. |
| `/change-password` | Pemilik/kasir · Akun/Profil atau login kasir baru | Perlu perbaikan | Perangkat: dapat menyelesaikan alur wajib dan melihat validasi, tetapi footer menutup konfirmasi saat keyboard terbuka (T-12). |
| `/payment-voice` | Pemilik/kasir · Akun/Profil | Baik | Perangkat: kontrol dan tes banner terlihat. Suara, preferensi setelah muat ulang, serta pemicu pembayaran belum diuji. |
| `/register/account` | Calon merchant · Login → Daftar | Perlu perbaikan | Perangkat: rekening tidak ditemukan ditangani dan rekening valid bisa lanjut. Tautan menjelaskan rekening eligible, dengan kontras rendah (T-21). |
| `/register/phone-mismatch` | Calon merchant · rekening dan HP berbeda | Baik | Perangkat: layar menjelaskan perbedaan dan menawarkan kembali untuk membetulkan nomor. Uji tampilan. |
| `/register/phone-ktp` | Calon merchant · HP berbeda | Baik | Perangkat: petunjuk foto menjelaskan kualitas yang dibutuhkan. Kamera pada layar ini belum diuji. |
| `/register/phone-liveness` | Calon merchant · Foto KTP | Belum terverifikasi | Kode: ada aksi mulai dan status sedang memverifikasi. Jalur simulasi dan kembali belum dijalankan. |
| `/register/email` | Calon merchant · langkah email | Baik | Perangkat: isian diterima dan fungsi email untuk login dijelaskan. |
| `/register/otp` | Calon merchant · langkah verifikasi email | Baik | Perangkat: OTP mock berhasil. Kode salah, kirim ulang dan urutan live belum diuji. |
| `/register/password` | Calon merchant · setelah OTP mock atau email live | Menghambat alur | Perangkat: aturan terlihat dan pembuatan berhasil. Kembali lalu mengirim lagi memicu konflik (T-3). |
| `/onboarding/submission-type` | Calon merchant · setelah password mock | Baik | Perangkat: pilihan pengajuan bisa dipilih dan lanjut. |
| `/onboarding/business-scale` | Calon merchant · jenis pengajuan mock | Baik | Perangkat: pilihan skala bisa dipilih dan lanjut. |
| `/onboarding/business-info` | Calon merchant · skala mock atau data pengajuan live | Perlu perbaikan | Perangkat: validasi dan lanjut berhasil. Penomoran pada jalur live ditelaah di T-23. |
| `/onboarding/category` | Calon merchant · Info usaha | Perlu perbaikan | Perangkat: kategori bisa dipilih. Kode menyediakan pencarian dan MCC. Jalur gagal muat (T-18) ditelaah lewat kode. |
| `/onboarding/address` | Calon merchant · Info usaha | Menghambat alur | Perangkat: validasi dan lanjut bekerja. Kembali sebelum menyimpan membuang alamat (T-4). Pemilih kota live ditelaah lewat kode (T-20). |
| Modal peta onboarding | Calon merchant · Alamat → Pilih di peta | Baik | Perangkat: ada petunjuk saat izin ditolak. Konfirmasi titik belum diuji. |
| `/onboarding/photos` | Calon merchant · Alamat | Menghambat alur | Perangkat: validasi berkas tampil. Galeri gagal serta kamera dan PDF memicu penutupan proses di AVD (T-2, T-11). Unggah berhasil belum diuji. |
| `/onboarding/review` | Calon merchant · Foto atau lanjutkan draf | Belum terverifikasi | Deep link tanpa data. Kode menyediakan ringkasan per bagian dan tombol Ubah. Kelengkapan, persetujuan, dan submit dengan data belum diuji (T-19, T-22). |
| `/onboarding/status` | Calon merchant · Login/pengiriman/notifikasi | Belum terverifikasi | Deep link hanya menampilkan “Memuat status…”. Kode menyediakan linimasa, tombol lanjutkan draf/revisi, dan coba lagi ketika gagal. |
| `/onboarding/revision` | Calon merchant · Status perlu revisi | Belum terverifikasi | Deep link tanpa data. Kode membatasi perubahan ke bidang yang ditandai pada jalur live dan menampilkan catatan. |
| `/onboarding/application-details` | Calon merchant · Mulai pengajuan atau Ubah di Tinjau (live) | Belum terverifikasi | Kode: petunjuk KTP/rekening dan validasi per kolom. Penyimpanan dan pemulihan draf perlu diuji. |
| `/home` | Pemilik · Login | Perlu perbaikan | Perangkat: dua tab dan jadwal settlement tampak. Huruf 1,5× membuat grafik bertabrakan dan FAB menutup isi (T-17). Sheet outlet dan interaksi M10 belum diuji pada perangkat. |
| `/qris` · statis | Pemilik · Home/Detail outlet | Baik | Perangkat: QR statis menjadi titik masuk. Kode M10 menambah pilihan outlet. Unduh, bagikan, dan pilihan outlet belum diuji di sesi ini. |
| `/qris` · input nominal | Pemilik · Home/QRIS statis | Perlu perbaikan | Perangkat: dapat memasukkan nominal. Back Android membuang input (T-8). |
| `/qris` · QR aktif | Pemilik · input nominal | Menghambat alur | Perangkat: QR berhasil dibuat dan ditampilkan. Setelah keluar, QR tidak bisa dibuka lagi dari Mutasi (T-1). Bayar, batal, kedaluwarsa belum diuji. |
| `/transactions` | Pemilik · Home | Perlu perbaikan | Perangkat: filter status membantu mencari pembayaran. Baris pada bundel uji tidak menampilkan jam (T-14). |
| `/transactions/[id]` | Pemilik · Mutasi/Home | Menghambat alur | Perangkat: status menunggu terlihat, tanpa jalur kembali ke QR aktif (T-1). Detail sukses belum diuji. |
| `/settlements` | Pemilik · Home tab Settlement | Baik | Perangkat: riwayat dan jadwal dapat ditemukan. Filter dan kasus gagal M10 tidak tercakup pada perangkat. |
| `/settlements/[id]` | Pemilik · Riwayat settlement | Baik | Perangkat: rincian pencairan dapat dibuka. Rekening historis dan pencairan ulang M10 belum diuji pada perangkat. |
| `/notifications` | Pemilik · Home | Baik | Perangkat: ada satu tempat untuk melihat notifikasi. Navigasi dari push dan penandaan dibaca belum diverifikasi. |
| `/account` | Pemilik · Home | Baik | Perangkat: bagian akun dapat dibuka dan keluar meminta konfirmasi. Entri Outlet M10 ditelaah dari kode. |
| `/outlets` | Pemilik · Akun → Outlet | Belum terverifikasi | Kode M10: daftar, batas 10 outlet, pesan kosong, dan coba lagi. |
| `/outlets/[id]` | Pemilik · Akun/Daftar outlet | Belum terverifikasi | Kode M10: status, QR statis, rekening, dan riwayat perubahan. |
| `/outlets/form` · tambah, ubah, ganti rekening, aktif/nonaktif | Pemilik · Daftar/Detail outlet | Belum terverifikasi | Kode M10: menjelaskan dampak perubahan, menyediakan pemilih lokasi dan tautan ke transaksi yang menghambat aksi. |
| Konfirmasi OTP outlet | Pemilik · Form outlet/permintaan tertunda | Belum terverifikasi | Kode M10: konfirmasi, kirim ulang dan batal. Pengiriman email serta perubahan setelah konfirmasi belum diuji pada perangkat. |
| `/pos` | Pemilik · Akun/Home | Baik | Perangkat: aktivasi, menu, dan panduan dapat diakses. Penonaktifan belum diuji. |
| `/pos/products` | Pemilik · POS | Baik | Perangkat versi lama: daftar dapat dibuka. Kode terbaru: pencarian, peringatan stok dan thumbnail pertama. Pemuatan foto belum diuji. |
| `/pos/products/[id]` | Pemilik · Daftar produk | Baik | Perangkat versi lama: detail dapat dibuka. Kode terbaru: aksi foto, stok masuk/koreksi dan coba lagi. Perubahan foto belum diuji. |
| `/pos/products/form` | Pemilik · Tambah atau Ubah produk | Perlu perbaikan | Perangkat versi lama: form dapat diisi, lalu back membuang isian (T-13). Kode terbaru menyediakan preview dan pesan foto. Unggah parsial serta keluar saat ada perubahan belum diuji ulang. |
| `/pos/categories` | Pemilik · POS | Perlu perbaikan | Perangkat: alasan menolak hapus kategori berisi produk jelas. Galat nama ganda mudah terlewat (T-15). |
| `/pos/cashiers` | Pemilik · POS | Perlu perbaikan | Perangkat: akun berhasil dibuat. Password awal bisa hilang dari tampilan akibat ketukan di luar sheet (T-9). |
| `/pos/cashiers/[id]` | Pemilik · Daftar kasir | Baik | Perangkat: detail akun dapat dibuka. Reset, nonaktif dan pemindahan outlet belum selesai diuji. |
| `/pos/orders` | Pemilik · POS | Perlu perbaikan | Perangkat: daftar tampil. Kode terkini menyediakan filter rinci, dengan hingga lima kelompok kontrol sebelum daftar (T-24). |
| `/pos/reports` | Pemilik · POS | Baik | Perangkat: laporan dapat dibuka. Ketepatan agregat, filter dan perbandingan outlet belum diuji pada perangkat. |
| `/kasir` · Katalog | Kasir/pemilik · Login/Mode Kasir | Menghambat alur | Perangkat: katalog dan keranjang dapat dipakai. Keluar dapat membuang pesanan (T-7) dan X mode pemilik bisa perlu berkali-kali (T-6). Thumbnail terkini ditelaah dari kode. |
| `/kasir` · Nominal | Kasir/pemilik · tab Nominal | Belum terverifikasi | Kode: aksi dipisah dari Katalog dan Riwayat. Pembuatan QR belum dijalankan. Cakupan QR nominal CASHIER produksi masih perlu keputusan. |
| `/kasir` · Riwayat | Kasir/pemilik · tab Riwayat | Baik | Perangkat: order menunggu dapat dibuka kembali. Kode M10 menampilkan filter tanggal dan status, belum diuji ulang. |
| `/kasir/checkout` | Kasir/pemilik · Keranjang | Menghambat alur | Perangkat: tunai selesai dan QRIS dibuat, tampilan rapi pada huruf 1,5×. Input tunai dapat menghasilkan kembalian salah (T-5). Diskon belum diuji. |
| `/kasir/order/[id]` | Kasir/pemilik · Checkout atau Riwayat, pemilik juga dari Transaksi POS | Perlu perbaikan | Perangkat: tunai lunas, QR menunggu dapat dibuka kembali, sheet refund tampil. Navigasi transaksi baru terkait T-6. Refund, batal dan layar penuh belum diuji sampai selesai. |
| `/kasir/qris` | Kasir/pemilik · QRIS Statis | Belum terverifikasi | Kode: rute tersendiri untuk QR outlet. Render, bagikan dan izin belum diuji. |
| `/kasir/profile` | Kasir/pemilik · ikon Profil | Baik | Perangkat: pengaturan akun dapat ditemukan. Alur ganti password diperiksa pada rute terpisah. |
| Banner pembayaran global | Pemilik/kasir · Pembayaran masuk atau Tes banner | Baik | Perangkat: preview terlihat lewat Tes banner. Callback, suara, dan kedatangan banner saat checkout belum diverifikasi. |

## Temuan menurut dampak

**Perangkat** merujuk ke uji mock 16 Desember. **Kode** merujuk ke telaah 18 Desember. Dampak pada kondisi yang belum dijalankan adalah konsekuensi yang diperkirakan dari implementasi.

| ID | Bukti, layar dan kondisi | Dampak | Rekomendasi |
| --- | --- | --- | --- |
| T-1 | Perangkat · `/qris`, QR dinamis aktif, lalu kembali. Back Android langsung ke Home, back header ke QRIS Statis. Riwayat menampilkan "Menunggu pembayaran", tetapi detailnya tanpa QR, cek, atau batal. | QR yang masih berlaku tidak bisa ditampilkan atau dibatalkan lagi; pemilik bisa membuat tagihan ganda. | Beri QR rute sendiri per ID dan buka lagi dari riwayat. Pola ini sudah jalan di order kasir (`kasir/order/[id]`). Sepakati kontrak pemulihan QR PENDING dengan backend (lihat pencocokan API). |
| T-5 | Perangkat · Checkout tunai: "Uang diterima" terisi total; mengetik 50000 menjadi 3800050000, kembalian Rp3.800.012.000. | Kembalian salah di depan pelanggan. | Pilih semua isi saat fokus atau mulai kosong; format ribuan; tolak nilai tidak wajar. |
| T-2 | Perangkat · Onboarding foto: setelah kamera atau pemilih PDF, aplikasi kembali ke Login (terjadi 2 dari 2 kali). Log menunjukkan Android kehabisan memori (emulator RAM 2,4 GB). `getPendingResultAsync` tidak dipakai. | Di mode mock seluruh isian hilang; dampak pada HP fisik belum diukur. Mode live menyimpan per langkah ke backend, belum diuji. | Pulihkan langkah terakhir dan hasil kamera yang tertunda. Simpan isian yang belum dikirim secara aman, dengan masa simpan dan penghapusan yang jelas untuk data KYC. |
| T-3 | Perangkat · Password pendaftaran: buat akun, kembali, Lanjut lagi → "Email sudah digunakan" (mode mock; R-1 ulasan lama). | Pengguna buntu di akun miliknya sendiri. | Bawa pengguna ke langkah berikutnya dari akun yang sudah dibuat. Jika kembali dari onboarding mock, tampilkan aksi lanjutkan alih-alih membuat akun lagi. |
| T-4 | Perangkat · Alamat usaha: isi, kembali sebelum menekan Lanjut, maju lagi → kosong. | Mengetik ulang. | Pertahankan isian sementara saat berubah. Sinkronkan bidang lengkap saat langkah disimpan dan pulihkan isian ketika layar dibuka lagi. |
| T-7 | Perangkat · Header kasir: satu ketukan ikon Keluar langsung logout dan mengosongkan keranjang. Akun pemilik punya dialog konfirmasi keluar. | Pesanan hilang. | Saat keranjang berisi, tampilkan konfirmasi yang menyebut jumlah barang dan akibat keluar. Pertahankan akses cepat untuk pergantian kasir saat keranjang kosong. |
| T-18 | Kode · [Kategori onboarding](../src/app/onboarding/category.tsx). Saat permintaan gagal, dialog tampil. Setelah dialog ditutup, layar menunjukkan “Kategori tidak ditemukan” dan menyarankan mengganti kata pencarian. | Calon merchant bisa mengira data tidak ada dan terhenti pada kolom wajib. | Tampilkan keadaan gagal muat dengan “Coba lagi”. Pakai keadaan hasil kosong setelah data berhasil dimuat. |
| T-12 | Perangkat · Ubah password, keyboard terbuka: field konfirmasi dan galatnya tertutup footer. | Simpan terasa tidak bereaksi. | Gulir ke galat pertama; tombol keyboard "Berikutnya". |
| T-9 | Perangkat · Password awal kasir: ketuk area gelap → sheet tertutup, password tidak bisa dilihat lagi. | Harus reset password. | Hanya tutup lewat "Selesai". |
| T-6 | Perangkat · Mode Kasir pemilik: setelah 2 transaksi, X perlu ditekan 3 kali. | Terasa macet. | Kembali ke instance katalog yang sama dari “Transaksi baru” dan uji satu ketukan X setelah beberapa checkout. |
| T-8 | Perangkat · `/qris` input nominal, back Android → Home, nominal hilang. | Mengulang input. | Samakan perilaku back sistem dan header, serta pertahankan nominal saat kembali ke formulir yang sama. |
| T-13 | Perangkat · Form produk baru, terisi, lalu kembali → dibuang tanpa konfirmasi. | Isian hilang. | Konfirmasi buang perubahan. |
| T-19 | Kode · [Tinjau onboarding](../src/app/onboarding/review.tsx). Footer menonaktifkan kirim sampai kedua persetujuan dicentang. Syarat & Ketentuan hanya teks pada label dan footer tidak menyebut alasan tombol nonaktif. Pada live, kelengkapan juga diperiksa. | Pengguna mungkin gagal memahami cara mengaktifkan kirim atau menyetujui ketentuan tanpa bisa membacanya di layar tersebut. | Tautkan dokumen legal yang disetujui PM, jelaskan syarat kirim di dekat tombol, serta arahkan ke persetujuan atau bidang yang masih kosong. |
| T-11 | Perangkat · Galeri onboarding gagal → pesan native mentah ("ExponentImagePicker… ActivityNotFoundException"). Pemicunya khas emulator ini, penanganannya umum. | Pengguna tidak tahu harus apa. | Pesan sendiri + "Ambil Foto" sebagai alternatif. |
| T-10 | Perangkat · Kolom dengan `TextField`: ketuk label atau tepi kotak tidak memfokuskan; tinggi area input 28 dp. Ikon mata 18 dp dengan hitSlop 10 dp per sisi (maksimum teoretis 38 dp). | Ketukan sering meleset. | Jadikan seluruh kotak target fokus; targetkan 48 dp di Android dan 44 pt di iOS. |
| T-22 | Kode · [Stepper](../src/components/ui/molecules/list.tsx), [Kategori POS](../src/app/%28main%29/pos/categories.tsx), dan [Tinjau](../src/app/onboarding/review.tsx). Stepper 30 dp + 4 dp per sisi (maksimum teoretis 38 dp); ikon kategori 18 dp dengan padding 8 dp dan hitSlop 6 dp per sisi (maksimum 46 dp); tombol [Ubah](../src/components/ui/atoms/button.tsx) 36 dp tanpa hitSlop dan label sama untuk semua kartu. | Ketukan mudah meleset. Nama “Ubah” yang berulang menyulitkan pencarian aksi yang tepat dengan pembaca layar. | Perbesar area tekan dengan jarak cukup. Beri nama spesifik seperti “Ubah alamat usaha”. Ukur area efektif dan uji urutan fokus dengan TalkBack. |
| T-21 | Kode dan hitung · tautan ketentuan rekening, placeholder form, batas kolom, dan teks “Dibatalkan” pada order POS memakai pasangan berkontras rendah yang tercantum di bawah. | Pengguna dengan penglihatan rendah bisa melewatkan petunjuk rekening, contoh format, atau status transaksi. | Pakai `link` untuk tautan, `muted` untuk teks bantu/status di latar putih, dan `borderStrong` pada bidang putih ketika batas diperlukan untuk mengenali area input. |
| T-17 | Perangkat · Home huruf 1,5×: "Uang masuk 7 hari" bertabrakan dengan total. FAB QRIS menutupi isi daftar. | Sulit dibaca. | Izinkan baris turun; tambah ruang bawah. |
| T-16 | Perangkat · Register/onboarding: ikon status bar putih di latar putih. | Jam dan baterai tak terlihat. | Atur status bar per layar. |
| T-20 | Kode · [Alamat live](../src/app/onboarding/address.tsx) memasukkan daftar master kota ke [SelectField](../src/components/ui/organisms/select-field.tsx) yang hanya menyediakan daftar gulir. | Mencari kota pada daftar panjang membutuhkan lebih banyak guliran. | Tambahkan pencarian nama kota/kabupaten, pertahankan pilihan saat menutup sheet dan bedakan hasil kosong dari gagal muat. |
| T-23 | Kode · live [OTP](../src/app/register/otp.tsx) menampilkan langkah 4 lalu mengarahkan ke Login. [Data pengajuan](../src/app/onboarding/application-details.tsx) tanpa nomor dilanjutkan oleh [Informasi usaha](../src/app/onboarding/business-info.tsx) pada langkah 7. | Calon merchant bisa mengira dua langkah terlewat atau salah memperkirakan sisa proses. | Gunakan penomoran sesuai jalur aktif, atau beri progres tersendiri untuk pembuatan akun dan pengajuan. |
| T-24 | Kode · [Transaksi POS](../src/app/%28main%29/pos/orders.tsx) menempatkan pemilih outlet serta filter waktu, status, metode, dan kasir (jika tersedia) sebelum daftar. | Pada layar kecil atau huruf besar, kontrol mengurangi ruang untuk membaca hasil. | Pertahankan filter yang paling sering dipakai di atas. Masukkan filter lain ke sheet dengan ringkasan filter aktif dan aksi reset. Ukur hasil pada huruf 1,5×. |
| T-14 | Perangkat · Riwayat transaksi: baris memuat tanggal dan status tanpa jam; kode terkini sudah menambah outlet dan masih tanpa jam. | Transaksi sulit dibedakan. | Tampilkan jam WIB, seperti di Home. |
| T-15 | Perangkat · Galat duplikat kategori tampil seperti teks bantuan biasa, bukan galat merah. | Mudah terlewat. | Pakai gaya galat field. |
| T-25 | Kode · judul “Masukin email” di [Email](../src/app/register/email.tsx) dan “Pastiin … udah sesuai” di [Alamat](../src/app/onboarding/address.tsx) muncul dalam proses yang juga memakai bahasa formal untuk persetujuan dan galat. | Pengguna perlu menyesuaikan diri dengan istilah dan nada saat berpindah antar langkah. | Tetapkan sapaan dan ragam bahasa untuk judul dan bantuan. Pertahankan istilah legal yang ditetapkan PM dan padankan istilah asing dengan label antarmuka. |

### Kontras

Rasio dihitung dari luminans relatif sRGB `(L terang + 0,05) / (L gelap + 0,05)` pada pasangan warna solid di [token tema](../src/theme/index.ts). Rasio ditampilkan dua desimal. Patokan AA adalah 4,5:1 untuk teks biasa dan 3:1 untuk teks besar serta petunjuk visual yang diperlukan untuk mengenali komponen atau keadaannya. [WCAG 2.2 · kontras teks](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Kontras nonteks](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

| Pasangan yang ditelusuri | Rasio | Penggunaan dan penilaian |
| --- | --- | --- |
| `orange` #E2600F / putih | 3,55:1 | Gagal untuk tautan 12,5 di [rekening](../src/app/register/account.tsx). |
| `link` #B4500A / putih | 5,13:1 | Lulus untuk tombol tautan seperti “Ubah” di Tinjau. |
| `placeholder` #A3B1AF / putih | 2,22:1 | Gagal untuk contoh format di [TextField](../src/components/ui/molecules/text-field.tsx) dan pencarian kategori. Kalimat petunjuk tetap perlu kontras ketika memberi informasi. |
| `border` #CFDCDA / putih | 1,41:1 | Batas TextField putih dan pencarian kategori samar. Prioritaskan batas pada bidang yang mengandalkan garis tersebut untuk menunjukkan area input. `SelectField` punya teks dan ikon panah tambahan. |
| `borderSoft` #DCE5E4 / putih | 1,28:1 | Dipakai pada garis pemisah kode negara dan bingkai ikon Foto KTP. Keduanya berfungsi sebagai dekorasi; garis putus-putus luar pada Foto KTP memakai warna lain. |
| `subtle` #6B7C7A / putih dan `surface` #F1F6F5 | 4,38:1 / 4,02:1 | Gagal untuk teks kecil “Dibatalkan” pada [baris order POS](../src/components/pos/order-row.tsx), termasuk saat ditekan. Komponen Home juga mendefinisikan warna status ini, tetapi [layanan Home](../src/services/home.ts) dan [mock](../src/mocks/home.ts) hanya menampilkan pembayaran sukses. |
| `borderStrong` #7F9592 / putih | 3,17:1 | Lulus untuk garis kontrol pilihan peran di Login. |
| `muted` #4E605E / putih | 6,65:1 | Lulus untuk label TextField; cocok untuk teks bantu kecil pada latar putih. |

### Kandidat navigasi setelah submit

Di mock, [Tinjau](../src/app/onboarding/review.tsx) mengganti rute aktif menuju Status dengan `replace`. Jalur live memakai `dismissTo`. [Layout onboarding](../src/app/onboarding/_layout.tsx) mematikan gestur pada Status. Perilaku tombol Back Android setelah submit dengan data belum diuji. Uji dari perjalanan lengkap mock dan live untuk memastikan form terkunci tidak muncul kembali, sesuai ONB-04/BC-07. Kandidat ini belum memiliki ID temuan.

## Pola lintas layar

- **Kembali dan keluar.** T-1, T-6, T-7, T-8, dan T-13 menunjukkan bahwa pengguna perlu bisa memperkirakan tujuan Back serta mengetahui kapan isian atau pesanan akan dibuang. Pertahankan pola pemulihan order QR dari Riwayat dan dialog keluar di Akun. PRD POS-16 meminta akses keluar terlihat untuk pergantian kasir; konfirmasi hanya ketika keranjang berisi tetap mendukung kebutuhan tersebut.
- **Validasi dan pemulihan.** Login menempatkan galat di dekat kolom, kategori onboarding memakai dialog lalu layar kosong, dan foto serta Tinjau memakai pemberitahuan dalam halaman. Gunakan galat inline untuk koreksi per kolom, pemberitahuan dengan aksi untuk gangguan unggah/muat, dan dialog untuk keputusan yang berdampak pada data. Pastikan footer dan keyboard tidak menutup galat (T-11, T-12, T-15, T-18).
- **Aksesibilitas mobile.** T-10, T-16, T-17, T-21 dan T-22 mencakup target sentuh, status bar, teks besar, dan kontras. Uji area sentuh efektif, urutan pembaca layar, serta huruf 1,5× pada perangkat. Pertahankan ruang konten seperti yang terlihat pada checkout saat skala huruf diperbesar.
- **Panduan yang diterapkan.** Pencarian lokal `ui-ux-pro-max` di domain UX menghasilkan *Back Button* untuk navigasi mobile, *Touch Target Size* (44 pt iOS, 48 dp Android), serta *Inline Validation* untuk semua platform. Ketiganya mendukung perbaikan Back, area sentuh, dan galat di dekat kolom. *Focusable Error Summary* yang juga muncul ditujukan ke web. Struktur bukti–dampak–rekomendasi dan kekuatan tiap layar mengikuti `design-critique`. Tolok ukur hierarki dan penekanan semantik dari `canvas` dipakai pada susunan laporan.

## Tiga prioritas

1. **Pulihkan QR dinamis pemilik dari Mutasi (T-1, T-8).** Buka ID tagihan yang sama dengan sisa waktu berdasarkan `validityPeriod`, serta aksi cek dan batal selama PENDING. Samakan Back header dan Back Android. Uji keluar dan buka lagi satu dari dua QR aktif, lalu bayar, batalkan, dan buka saat sudah kedaluwarsa.
2. **Pulihkan pendaftaran setelah gangguan (T-2, T-3, T-4).** Pertahankan isian alamat saat berpindah langkah dan sediakan “Lanjutkan pendaftaran” ketika proses berhenti. Uji proses dihentikan setelah membuka kamera/PDF, isian yang belum tersimpan, dan pengiriman ulang setelah akun sudah dibuat. Verifikasi jalur live dengan akun staging dan perangkat fisik.
3. **Amankan checkout tunai dan keluar dari Kasir (T-5, T-6, T-7).** Mulai “Uang diterima” kosong, tampilkan format ribuan, dan validasi sebelum menampilkan kembalian. Saat keranjang berisi, konfirmasi sebelum logout. Setelah beberapa transaksi, satu ketukan X harus menutup Mode Kasir pemilik.

Tautan ke artefak tiga prioritas ditambahkan pada tahap serah terima berikutnya. [Handoff artefak](mobile-ux-audit-handoff.md#rencana-artefak-claude-code)

## Usulan opsional

- **Pintasan “Uang pas”.** Total sudah diketahui saat checkout (T-5). Pintasan eksplisit mengurangi ketukan untuk nominal yang tepat, sambil membiarkan pengguna mengetik dari kolom kosong untuk uang lebih.
- **Reset filter Transaksi POS dengan satu ketukan.** Daftar memiliki sampai lima kelompok filter (T-24). Saat lebih dari satu filter diterapkan, reset mempercepat perpindahan dari pencarian terperinci kembali ke daftar awal.

## Pencocokan PRD dan API

| Topik | Hasil pencocokan |
| --- | --- |
| HOME-01, QR-02, QR-09 dan OUT-09 | PRD meminta “Terima Pembayaran” untuk QR berisi nominal dan akses QRIS statis outlet. Kode terkini menampilkan tombol “Terima Pembayaran”, FAB “QRIS”, pemilih outlet dan nama outlet pada pembayaran. Uji posisi dan keterbacaan kedua aksi pada perangkat masih diperlukan. [PRD v2.2](PRD%20-%20wondr%20Merchant.md) · [Home](../src/app/%28main%29/home.tsx) · [Baris pembayaran](../src/components/home/payment-row.tsx) |
| T-1, QR-03/09, POS-14 dan BC-12–17 | QR dinamis tanpa order berlaku 15 menit dan satu kali bayar. Pemilik boleh punya beberapa QR aktif, masing-masing dengan waktu absolut. `GET /payments/{paymentId}` memakai skema `Payment`, dengan `validityPeriod` opsional dan nullable serta tanpa `qrString` yang didokumentasikan untuk PENDING. Respons pembuatan `DynamicQris` memuat keduanya. Endpoint inquiry dan cancel ada. Buka ulang order POS menyediakan `OrderPayment.qrString` dan `validityPeriod`; endpoint ini khusus order. [Detail pembayaran](apidog/endpoints/detail-pembayaran-48166719e0.md) · [Pembuatan QR](apidog/endpoints/terima-pembayaran-qris-dinamis-48166717e0.md) · [Inquiry](apidog/endpoints/cek-pembayaran-manual-48166720e0.md) · [Batal](apidog/endpoints/batalkan-pembayaran-pending-48166721e0.md) · [Buka ulang order](apidog/endpoints/buka-kembali-order-qris-pending-48166756e0.md) |
| Onboarding · ONB-01–06, ONB-09/13, BC-06/07/11/32 | PRD meminta draf per langkah, validasi, berkas wajib, kelengkapan dan dua persetujuan, lalu data terkunci kecuali bidang revisi. Apidog mendokumentasikan draf parsial, kelengkapan dan submit. Live membuat akun lalu verifikasi email; mock yang diuji mengikuti urutan OTP lalu password. Nomor HP berbeda tetap memakai verifikasi simulasi sebagaimana ONB-13. Pemulihan sebelum menyimpan, submit, buka kembali dokumen, dan revisi berisi data belum terbukti pada perangkat. [Simpan draf](apidog/endpoints/simpan-draft-pengajuan-48166700e0.md) · [Kelengkapan](apidog/endpoints/ringkasan-kelengkapan-48166701e0.md) · [Submit](apidog/endpoints/submit-resubmit-pengajuan-48166702e0.md) · [Registrasi](apidog/endpoints/registrasi-owner-48166687e0.md) |
| Refund · POS-10, BC-22/23/28/43 | Kontrak dan PRD membatasi refund ke OWNER untuk seluruh order lunas, alasan wajib dan paling lambat tujuh hari kalender WIB. Stok dikembalikan. Untuk QRIS, refund dicatat tanpa pengembalian dana otomatis, pembayaran tetap SUCCESS, order yang sudah direfund sebelum settlement dikecualikan, dan settlement selesai tidak dibalik. UI menyediakan penjelasan QRIS dan alasan. Uji hanya membuka sheet. [Refund OWNER](apidog/endpoints/refund-order-owner-48166758e0.md) · [Layar order](../src/app/kasir/order/%5Bid%5D.tsx) |
| M10 · OUT-01–09, AUTH-08, CSH-04, BC-47–53 | M10 tercatat sebagai rencana ketika bukti perangkat dikumpulkan. Kode terkini sudah memiliki daftar/detail/form outlet, OTP perubahan, penempatan dan kode outlet kasir, serta filter outlet lintas layar. Nama outlet ditampilkan pada Home dan Mutasi. Apidog mewajibkan klien mengirim `outletCode`. Cakupan M10 yang lebih baru diinventarisasi dari kode dan audit terpisah. Ketiadaan bukti pada bundel 16 Desember tidak dicatat sebagai bug M10. [Audit implementasi M10](mobile-implementation-audit.md#pemeriksaan-ulang-untuk-m10--17-desember-2026) · [Login kasir](apidog/schemas/cashierloginrequest-19213337d0.md) · [OTP outlet](apidog/endpoints/konfirmasi-perubahan-outlet-dengan-otp-48578225e0.md) |

Ulasan lama dipakai sebagai pembanding. Konflik pembuatan ulang akun mock (R-1) memiliki bukti T-3. Pertanyaan lama tentang keberadaan filter outlet dan kode outlet telah dijawab oleh v2.2. Temuan dan keputusan di atas mengikuti bukti sesi 16 Desember atau kode dan kontrak yang dicek kembali. [Ulasan UX sebelumnya](mobile-ux-review.md)

## Keputusan untuk PM dan backend

- **Backend dan PM · Pemulihan QR (T-1).** Tentukan apakah detail pembayaran dinamis tanpa order akan menjamin `qrString` dan `validityPeriod` selama PENDING atau tersedia endpoint buka ulang khusus OWNER. Tetapkan keadaan ketika QR sudah lunas, batal, atau kedaluwarsa sebelum dibuka ulang. Gunakan ID pembayaran yang sama untuk cek dan batal.
- **PM · Aksi utama Home.** PRD menetapkan “Terima Pembayaran” dan akses QRIS statis. Putuskan posisi dan label yang membedakan keduanya dengan jelas saat huruf diperbesar. Kode outlet kasir dan label outlet pada riwayat sudah menjadi keputusan v2.2; verifikasi keterbacaannya bersama uji M10.
- **PM dan backend · Pemulihan pendaftaran (T-2–T-4, T-19, T-23).** Sepakati progres yang ditampilkan setelah verifikasi email, pemulihan isian yang belum tersimpan dengan batas penyimpanan data KYC, serta perilaku akun yang sudah dibuat saat jaringan putus. Sediakan URL dan versi Syarat & Ketentuan serta kebijakan privasi yang digunakan saat submit.
- **PM dan backend · Nominal CASHIER.** Tentukan apakah tab Nominal tetap tampil pada live untuk CASHIER. Mode mock menyediakan jalur ini, sementara kontrak Terima Pembayaran membatasi aksi ke OWNER. [Kontrak QR dinamis](apidog/endpoints/terima-pembayaran-qris-dinamis-48166717e0.md)
- **Backend dan QA · Data uji M10 dan refund.** Siapkan akun staging yang punya outlet utama dan tambahan, kasir terpasang, saldo/settlement, order di batas tujuh hari WIB, serta OTP. Verifikasi checkout dan atribusi per outlet, keadaan refund sebelum/sesudah settlement, dan pembayaran ke QR statis outlet nonaktif.
