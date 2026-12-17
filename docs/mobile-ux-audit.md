# Audit UX Mobile: wondr Merchant (DRAF)

> Status 16 Des 2026: pengujian perangkat selesai sebatas cakupan di bawah. Belum selesai: inventaris dan rating per layar, artefak visual, perbandingan kontras, pencocokan PRD/API lengkap.

## Cakupan uji

- Android 15 (emulator Pixel 4, 1080×2280, ±393×829 dp), Expo Go 58, mode mock, bundel produksi. Huruf 1,0× dan sebagian layar 1,5×.
- iOS, tablet, TalkBack, dan backend asli belum diuji.
- Layar produk sedang diubah pihak lain (foto produk, sejak ±14.09). Bundel uji dibuat sebelum perubahan itu.
- Tinjau, status, dan revisi hanya dibuka lewat deep link tanpa data. Pengiriman pengajuan sampai selesai belum terverifikasi.
- Refund, laporan, dan lupa password dibuka sebagian; alurnya belum diselesaikan.

## Tiga prioritas (usulan)

1. **QR dinamis pemilik hilang saat layar ditinggalkan** (T-1).
2. **Pendaftaran tidak tahan gangguan**: isian hilang dan ada jalan buntu (T-2, T-3, T-4).
3. **Kasir: nominal tunai salah dan keluar tidak terduga** (T-5, T-6, T-7).

## Temuan terkonfirmasi di perangkat

| ID | Layar dan kondisi | Dampak | Rekomendasi |
| --- | --- | --- | --- |
| T-1 | `/qris`, QR dinamis aktif, lalu kembali. Back Android langsung ke Home, back header ke QRIS Statis. Riwayat menampilkan "Menunggu pembayaran", tetapi detailnya tanpa QR, cek, atau batal. | QR yang masih berlaku tidak bisa ditampilkan atau dibatalkan lagi; pemilik bisa membuat tagihan ganda. | Beri QR rute sendiri per ID dan buka lagi dari riwayat. Pola ini sudah jalan di order kasir (`kasir/order/[id]`). Cek apakah `GET /payments/{id}` mengirim `qrString`. |
| T-2 | Onboarding foto: setelah kamera atau pemilih PDF, aplikasi kembali ke Login (terjadi 2 dari 2 kali). Log menunjukkan Android kehabisan memori (emulator RAM 2,4 GB). `getPendingResultAsync` tidak dipakai. | Di mode mock seluruh isian hilang; di ponsel RAM kecil risikonya nyata. Mode live menyimpan per langkah ke backend, belum diuji. | Simpan draf lokal dan pulihkan hasil kamera yang tertunda. |
| T-3 | Password pendaftaran: buat akun, kembali, Lanjut lagi → "Email sudah digunakan" (mode mock; R-1 ulasan lama). | Pengguna buntu di akun miliknya sendiri. | Jangan bisa kembali ke langkah yang sudah selesai, atau lanjutkan akun yang baru dibuat. |
| T-4 | Alamat usaha: isi, mundur satu langkah, maju lagi → kosong. | Mengetik ulang. | Simpan isian saat berubah, bukan saat Lanjut. |
| T-5 | Checkout tunai: "Uang diterima" terisi total; mengetik 50000 menjadi 3800050000, kembalian Rp3.800.012.000. | Kembalian salah di depan pelanggan. | Pilih semua isi saat fokus atau mulai kosong; format ribuan; tolak nilai tidak wajar. |
| T-6 | Mode Kasir pemilik: setelah 2 transaksi, X perlu ditekan 3 kali. | Terasa macet. | "Transaksi baru" memakai `dismissTo("/kasir")`. |
| T-7 | Header kasir: satu ketukan ikon Keluar langsung logout dan mengosongkan keranjang. Pemilik mendapat konfirmasi. | Pesanan hilang. | Konfirmasi yang sama, atau pindahkan ke Profil. |
| T-8 | `/qris` input nominal, back Android → Home, nominal hilang. | Mengulang input. | Ikut perbaikan T-1. |
| T-9 | Password awal kasir: ketuk area gelap → sheet tertutup, password tidak bisa dilihat lagi. | Harus reset password. | Hanya tutup lewat "Selesai". |
| T-10 | Semua `TextField`: ketuk label atau tepi kotak tidak memfokuskan; target hanya 28 dp. Ikon mata 18 dp (dengan hitSlop 38 dp). | Ketukan sering meleset. | Jadikan seluruh kotak target fokus; minimal 48 dp. |
| T-11 | Galeri onboarding gagal → pesan native mentah ("ExponentImagePicker… ActivityNotFoundException"). Pemicunya khas emulator ini, penanganannya umum. | Pengguna tidak tahu harus apa. | Pesan sendiri + "Ambil Foto" sebagai alternatif. |
| T-12 | Ubah password, keyboard terbuka: field konfirmasi dan galatnya tertutup footer. | Simpan terasa tidak bereaksi. | Gulir ke galat pertama; tombol keyboard "Berikutnya". |
| T-13 | Form produk baru, terisi, lalu kembali → dibuang tanpa konfirmasi. | Isian hilang. | Konfirmasi buang perubahan. |
| T-14 | Riwayat transaksi: baris hanya tanggal + status, tanpa jam. | Transaksi sulit dibedakan. | Tampilkan jam, seperti di Home. |
| T-15 | Galat duplikat kategori tampil seperti teks bantuan biasa, bukan galat merah. | Mudah terlewat. | Pakai gaya galat field. |
| T-16 | Register/onboarding: ikon status bar putih di latar putih. | Jam dan baterai tak terlihat. | Atur status bar per layar. |
| T-17 | Home huruf 1,5×: "Uang masuk 7 hari" bertabrakan dengan total. FAB QRIS menutupi isi daftar. | Sulit dibaca. | Izinkan baris turun; tambah ruang bawah. |

## Yang sudah baik

- Login beradaptasi dengan keyboard; validasi inline jelas.
- Wajib ganti password kasir aman, dengan jalan keluar.
- QR order kasir bisa dibuka lagi dari Riwayat.
- Peta menjelaskan cara lanjut saat izin lokasi ditolak.
- Kategori berisi produk tidak bisa dihapus dan alasannya dijelaskan.
- Checkout tetap rapi pada huruf 1,5×.

## Perlu dikonfirmasi

- Backend: apakah detail pembayaran PENDING mengembalikan `qrString` dan waktu kedaluwarsa?
- PM: tombol utama Home "QRIS" atau "Terima Pembayaran" (HOME-01/QR-09)?
- PM: kode outlet di login kasir dan nama outlet di transaksi (PRD v2.2).
