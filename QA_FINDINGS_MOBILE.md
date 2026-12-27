# Laporan QA Mobile: wondr merchant (Android)

Diuji di HP 26-27 Desember 2026 pada `main` @ `414c7fd`. Bagian yang berubah diuji ulang di HP pada 27 Desember 2026 dengan `f5ec48e`. Laporan ini hanya berisi temuan; tidak ada kode yang diubah.

## 1. Ringkasan

Alur utama berjalan: terima QRIS, jual tunai, kelola produk, dan akun kasir selesai tanpa crash, ANR, atau galat JS. Risiko terbesar ada pada **uang yang tidak terlihat atau salah dibaca**, bukan pada kestabilan. Aplikasi belum siap dirilis sebelum temuan Kritis dan Tinggi selesai.

| Tingkat | BUG | UI | UX | Jumlah |
|---|---|---|---|---|
| Kritis | 2 | 0 | 0 | 2 |
| Tinggi | 4 | 0 | 2 | 6 |
| Sedang | 13 | 3 | 16 | 32 |
| Rendah | 1 | 10 | 19 | 30 |
| **Total** | 20 | 13 | 37 | **70** |

Jumlah di atas adalah temuan yang masih terbuka. R5 dan R26 sudah selesai, sedangkan R31 dan R32 baru.

**Lima prioritas**

1. **K1**: beri tahu pemilik saat ada pembayaran yang masuk setelah QR berakhir.
2. **T1**: cegah tagihan ganda setelah Pindai QR dari checkout.
3. **K2**: betulkan "Total settlement terakhir".
4. **T2**: cegah salin katalog dari outlet kosong, dan pastikan backend menolaknya.
5. **T3**: buat APK dengan Firebase, supaya push pembayaran datang.

### Pembaruan `f5ec48e` (PR #17-#28)

Typecheck lolos dan 1.306 unit test lulus. Isi perubahannya:

| Area | Perubahan |
|---|---|
| QRIS Pemilik (#18, #19, #25-#27) | Tombol QRIS di Beranda membuka QRIS statis. Statis, Nominal, dan Pindai QR menjadi tab di satu layar |
| Pindai QR pelanggan (#22, #26) | Nominal besar dengan keypad, senter, animasi pindai, ringkasan dengan tombol Ubah |
| Unduh QRIS (#28) | PNG berisi nama merchant, outlet, dan NMID, menggantikan SVG |
| Form (#20) | Tombol tetap aktif dan menyebut apa yang kurang, di pendaftaran, reset password, OTP outlet, akun kasir, dan salin katalog |
| Tampilan (#17, #21, #23, #24) | Ikon Beranda, ikon salin katalog, panah settlement, sumbu grafik laporan |

**Hasil uji ulang di HP**

| ID | Hasil | Rincian | Bukti |
|---|---|---|---|
| R5 | Selesai | Rekening, email, password, OTP, dan akun kasir menyebut apa yang kurang | u-002, u-005, u-007, u-027 |
| R26 | Selesai | Nominal memakai titik ribuan dan batas maksimal tertulis | u-013, u-018 |
| S22 | Sebagian | PNG utuh, berisi nama outlet dan NMID, QR terbaca (mock dan live). Masih memilih folder, tanpa pesan berhasil. Berkas outlet kedua bernama "qris-statis (1).png" | u-png-mock, u-png-live |
| R10 | Sebagian | Kode kosong diberi pesan. Perilaku saat kode salah belum diseragamkan (dari kode) | u-007 |
| S14 | Sebagian | Tiga tab QRIS berbagi outlet yang dipilih. Dari "Semua outlet", tab Statis tetap diam-diam memakai outlet utama | u-011, u-012 |
| K1 | Masih ada | Outlet tetap "—", hasilnya 0 saat difilter per outlet | u-043, u-044 |
| K2 | Masih ada | Mock: Beranda Rp244.000, yang cair pada 27 Des Rp564.000 | u-009, u-010 |
| T1 | Masih ada | Rp36.000 Berhasil, pesanan tetap 2 item dan bisa ditagih lagi | u-021, u-022 |
| T2 | Masih ada | Terulang: "0 produk", enam produk tersisa menjadi Nonaktif | u-025, u-026 |
| T6 | Masih ada | Rp15.000 yang lunas pukul 00.00 tetap masuk Sabtu | u-041 |
| S8 | Masih ada | Tertulis 5, padahal 6 produk aktif di layar pertama sudah Habis | u-053 |
| S23 | Masih ada | Catatan "QA ulang" tidak tampil setelah dibayar | u-051 |
| S24 | Masih ada | Notifikasi pembayaran tetap tanpa nama outlet. Bagian stok dan login tidak diulang | u-052 |
| R27 | Masih ada | Back Android saat kamera terbuka langsung ke Beranda dan nominal hilang | Dump layar |

Dari 8 temuan Kritis dan Tinggi, **belum ada yang diperbaiki**. T3 tidak diulang karena APK di HP masih yang lama, T4 dan T5 tidak diulang karena kodenya tidak berubah. Temuan yang tidak disebut di tabel tidak tersentuh oleh pull ini.

**Temuan baru:** R31 dan R32, keduanya di layar QRIS yang baru.

**Yang lulus:** tiga tab QRIS, juga di 360dp dengan font 1.3; senter, Ubah, dan animasi pindai; animasi berhenti saat animasi HP dimatikan; ikon Beranda; label grafik 30 hari.

## 2. Lingkungan uji dan cakupan

| Hal | Nilai |
|---|---|
| Kode | `main` @ `414c7fd`, lalu uji ulang bagian yang berubah pada `f5ec48e` |
| Perangkat | Xiaomi 2412DPC0AG, Android 16 (HyperOS 3), 1220x2712, 520 dpi (sekitar 375dp) |
| Aplikasi | Expo Go 58.0.7 dari kode lokal, mode live dan mock dengan proses terpisah |
| APK staging | `id.co.bni.wondrmerchant.dev` 0.1.11 (versionCode 1), dipasang 26 Des 23.27. Data yang tampil live, jadi yang aktif adalah update OTA. Commit isi OTA tidak bisa dipastikan |
| Alat | adb: screencap, uiautomator, input, logcat |

Tabel cakupan di bawah adalah hasil uji HP pada `414c7fd`. Hasil uji ulang `f5ec48e` ada di bagian 1.

Catatan: konfigurasi, nama rute, akun mock, dan laporan QA web sudah dibaca sebelum Tahap 1. Kode layar, PRD, dan dokumen UX dibaca sesudahnya.

**Cakupan 55 rute:** 29 lulus, 19 sebagian, 5 gagal, 2 tidak teruji. "Lulus" berarti skenario yang dijalankan berhasil; temuan UI/UX kecil tetap bisa ada.

| Rute | Status | Keterangan |
|---|---|---|
| `index` | Lulus | Splash 3 detik |
| `(auth)/welcome` | Tidak teruji | Hanya tampil di pemasangan baru |
| `(auth)/login` | Sebagian | Kunci 5 kali, POS nonaktif, dan salah outlet diuji. Lihat temuan login |
| `(auth)/forgot-password` | Sebagian | Alur lulus di mock. Kolom login tidak dikosongkan |
| `change-password` | Lulus | Mock (pemilik) dan live (wajib ganti, kasir) |
| `payment-voice` | Sebagian | Banner lulus. Suara tidak bisa didengar lewat adb |
| `register/account` | Lulus | Alur daftar lengkap (mock) |
| `register/email` | Lulus | Alur daftar lengkap (mock) |
| `register/otp` | Lulus | Lihat temuan OTP |
| `register/password` | Lulus | Alur daftar lengkap (mock) |
| `register/phone-mismatch` | Lulus | Mock |
| `register/phone-ktp` | Lulus | Mock, foto uji |
| `register/phone-liveness` | Lulus | Hanya simulasi |
| `onboarding/submission-type` | Lulus | Alur daftar lengkap (mock) |
| `onboarding/business-scale` | Lulus | Alur daftar lengkap (mock) |
| `onboarding/business-info` | Lulus | Alur daftar lengkap (mock) |
| `onboarding/category` | Lulus | Alur daftar lengkap (mock) |
| `onboarding/address` | Sebagian | Cari alamat gagal |
| `onboarding/photos` | Sebagian | Kamera dan izin ditolak diuji. Galeri dan PDF tidak |
| `onboarding/review` | Lulus | Alur daftar lengkap (mock) |
| `onboarding/status` | Lulus | Alur daftar lengkap (mock) |
| `onboarding/revision` | Lulus | Alur daftar lengkap (mock) |
| `onboarding/application-details` | Tidak teruji | Hanya ada di live dan butuh akun calon merchant baru |
| `(main)/home` | Gagal | Angka settlement salah (K2) |
| `(main)/notifications` | Gagal | Pembayaran perlu ditinjau tidak muncul (K1) |
| `(main)/account` | Lulus | Keluar dari semua perangkat tidak dijalankan (dilarang) |
| `(main)/qris` | Sebagian | Nominal, dinamis, statis, dan PDF lulus. Unduh kini PNG. Diuji ulang pada `f5ec48e` |
| `(main)/qr/[id]` | Lulus | Bayar, batal, kedaluwarsa, buka ulang, gagal, ganda, nominal tidak cocok |
| `(main)/transactions/index` | Gagal | Pencarian transaksi lama dan filter perlu ditinjau |
| `(main)/transactions/[id]` | Sebagian | Catatan hilang |
| `(main)/settlements/index` | Sebagian | Live dan mock |
| `(main)/settlements/[id]` | Lulus | Termasuk settlement gagal (mock) |
| `(main)/reports` | Sebagian | Angka 30 hari cocok dengan API. Rekap/ekspor tidak diuji |
| `(main)/outlets/index` | Lulus | Alur daftar lengkap (mock) |
| `(main)/outlets/form` | Sebagian | Live berhenti di OTP. Nonaktif lulus di mock. Ganti rekening tidak diuji |
| `(main)/outlets/[id]` | Lulus | Alur daftar lengkap (mock) |
| `(main)/pos/index` | Sebagian | Aktif/nonaktif lulus di mock. "Semua aman" keliru |
| `(main)/pos/orders` | Lulus | Termasuk refund oleh pemilik |
| `(main)/pos/reports` | Sebagian | Dibuka dan angkanya dicocokkan lewat Laporan, rute lamanya tidak diuji terpisah |
| `(main)/pos/categories` | Sebagian | Daftar dibuka. Tambah, ubah, dan hapus tidak diuji |
| `(main)/pos/cashiers/index` | Lulus | Buat akun kasir QA |
| `(main)/pos/cashiers/[id]` | Sebagian | Riwayat login dilihat. Reset, pindah outlet, dan nonaktif tidak diuji |
| `(main)/pos/products/index` | Gagal | Salin katalog dari outlet kosong (T2) |
| `(main)/pos/products/form` | Sebagian | Satuan (live) dan paket (mock) lulus. Unggah foto tidak diuji |
| `(main)/pos/products/[id]` | Lulus | Stok masuk dan tap ganda |
| `kasir/index` | Lulus | Katalog, Nominal, Statis |
| `kasir/checkout` | Gagal | Pindai QR dari pesanan (T1) dan diskon 150% |
| `kasir/history` | Sebagian | Jam terpotong |
| `kasir/order/[id]` | Sebagian | Tunai, QRIS, batal, refund, offline |
| `kasir/profile` | Lulus | Alur daftar lengkap (mock) |
| `kasir/qris` | Lulus | Alur daftar lengkap (mock) |
| `kasir/stock` | Lulus | Alur daftar lengkap (mock) |
| `kasir/templates` | Lulus | Tambah dan duplikat (mock) |
| `qris-cpm/index` | Sebagian | Izin kamera ditolak lulus (live). Pemindaian memakai QR demo |
| `qris-cpm/[id]` | Sebagian | Hasil berhasil di mock. Menunggu dan gagal tidak diuji |

## 3. Hasil Tahap 1 per persona

| Persona | Tugas | Hasil | Catatan |
|---|---|---|---|
| Calon merchant (mock) | Daftar sampai mengirim pengajuan | Berhasil | 10 langkah. Tersendat di pencarian alamat |
| Calon merchant (mock) | Cek status dan perbaiki revisi | Berhasil | Hanya foto terkait yang diminta |
| Pemilik (live) | Uang hari ini dan kapan cair | Berhasil | 2 langkah |
| Pemilik (live) | Terima QRIS Rp15.000 | Berhasil | 3 langkah, lunas dalam hitungan detik |
| Pemilik (live) | Cari transaksi lama | Gagal sebagian | Lihat T5 |
| Pemilik (live) | Tambah produk dan stok | Berhasil | 4 langkah ditambah isian |
| Pemilik (live) | Buat akun kasir | Berhasil | 5 langkah |
| Pemilik (live) | Lihat produk terlaris | Berhasil | 5 langkah, letaknya paling bawah |
| Pemilik (mock) | Cari tahu settlement gagal | Berhasil | 4 langkah, peringatannya tidak bisa diketuk |
| Kasir (live) | Login pertama | Berhasil setelah 1 gagal | Kode outlet salah sejak awal |
| Kasir (live) | Jual tunai dan kembalian | Berhasil | Rp4.000, terima Rp10.000, kembali Rp6.000 |
| Kasir (live) | Jual QRIS, catatan, perbaiki salah input | Berhasil | Lunas otomatis |
| Kasir (live) | Cari struk dan cek stok | Berhasil | Jam terpotong, stok benar |

## 4. Temuan

BUG diulang atau dicocokkan dengan API/kode, kecuali T6, S5, S18, S20, S25, R31 yang baru dijalankan sekali. Path tanpa awalan ada di `src/`. Screenshot ada di `qa-screenshots/`.

### Kritis

#### K1 · Uang pembeli yang masuk setelah QR berakhir tidak diberitahukan ke pemilik

**BUG** · Mobile + backend · Live · Beranda, Notifikasi, Riwayat Transaksi

- **Langkah:** Buat QR dinamis, batalkan, lalu bayar QR itu lewat simulator. Buka Beranda, Notifikasi, dan Riwayat Transaksi.
- **Aktual:** Pembayaran tercatat "Dalam pemeriksaan", tetapi tidak ada notifikasi dan tidak ada tanda di Beranda. Riwayat menyembunyikannya karena bawaan filter "Berhasil". Bila pemilik memfilter outletnya, hasilnya 0 dari 6 karena outlet di API null. Detailnya hanya menulis "sedang diperiksa". Terulang di 3 skenario: bayar setelah batal, nominal tidak cocok, dan callback ganda.
- **Seharusnya:** Pemilik diberi tahu, melihat outlet dan pesanan asalnya, dan tahu langkah berikutnya.
- **Dampak:** Pembeli sudah membayar, tetapi pemilik tidak tahu. Uang bisa tidak ditagih atau tidak dikembalikan.
- **Penyebab:** Backend tidak mengisi outlet untuk status ini. Di mobile, transactions/index.tsx:27 memakai bawaan SUCCESS.
- **Saran:** Tampilkan "Perlu ditinjau (n)" di Beranda dan di atas Riwayat, kirim notifikasi, dan isi outlet serta pesanan asal di backend.
- **Bukti:** v-093, v-105, v-106, v-133, v-134

#### K2 · "Total settlement terakhir" lebih kecil dari yang benar-benar cair pada tanggal itu

**BUG** · Mobile · Live + mock · Beranda, tab Settlement

- **Langkah:** Buka Beranda > Settlement, lalu bandingkan dengan daftar settlement tanggal yang sama di API.
- **Aktual:** Tertulis Rp26.000 "dari … transaksi di tanggal 24 Des 2026", padahal pada 24 Des cair Rp76.020 (08.00: Rp50.020, 14.00: Rp26.000). Di mock Rp345.000, seharusnya Rp598.000.
- **Seharusnya:** Angka sesuai keterangannya: total satu tanggal, atau tulis "jadwal 14.00".
- **Dampak:** Pemilik mengira uang yang cair kurang dan salah mencocokkan mutasi rekening.
- **Penyebab:** home.tsx, loadSettlements hanya menjumlah item dengan periodEnd terbaru, sedangkan teksnya memakai tanggal.
- **Saran:** Jumlahkan per tanggal, atau ubah keterangan menjadi jam jadwalnya.
- **Bukti:** m-036, m-038, v-026

### Tinggi

#### T1 · Pesanan yang sudah dibayar lewat Pindai QR tetap tampil seperti belum dibayar

**UX** · Mobile + keterbatasan backend · Mock (terbukti), live (dialog) · Ringkasan Pesanan, Pindai QR

- **Langkah:** Isi keranjang, Ringkasan Pesanan > Pindai QR > Lanjut pindai > Proses pembayaran > Selesai.
- **Aktual:** Rp36.000 berstatus Berhasil, lalu layar kembali ke pesanan yang sama dengan tombol Buat QR dan Tunai aktif. Stok tetap 50 dan pesanan tidak masuk Riwayat Kasir.
- **Seharusnya:** Pesanan ditandai lunas, stok berkurang, dan keranjang kosong.
- **Dampak:** Pelanggan bisa tertagih dua kali. Stok dan laporan penjualan meleset.
- **Penyebab:** Server belum bisa mengaitkan CPM ke pesanan (komentar di kasir/checkout.tsx:138). Ada dialog peringatan, tetapi hanya sebelum membayar.
- **Saran:** Sampai backend siap, kosongkan keranjang atau tampilkan "Sudah dibayar Rp36.000" setelah lunas, atau sembunyikan Pindai QR di checkout.
- **Bukti:** m-119, m-120, m-121

#### T2 · Menyalin dari outlet yang katalognya kosong menghapus katalog tujuan

**BUG** · Mobile (backend belum dipastikan) · Mock · Produk & Stok, Salin katalog

- **Langkah:** Produk & Stok > Salin katalog dari outlet lain > pilih outlet tanpa produk > Ganti katalog tujuan.
- **Aktual:** "0 produk dan 0 kategori baru". Semua produk tujuan menjadi Nonaktif atau hilang, tanpa konfirmasi akhir.
- **Seharusnya:** Outlet kosong tidak bisa dipilih, atau ada peringatan berisi jumlah produk yang akan hilang.
- **Dampak:** Seluruh katalog hilang dalam 3 ketukan dan outlet tidak bisa berjualan. Judul tautannya juga terdengar seperti menambah.
- **Penyebab:** catalog-copy-sheet.tsx tidak menampilkan jumlah produk sumber. Mock tidak menolak sumber kosong. Backend tidak diuji karena dilarang di live.
- **Saran:** Tampilkan "0 produk" di pilihan sumber dan nonaktifkan, minta konfirmasi akhir, dan tolak juga di backend.
- **Bukti:** m-073, m-074, m-075

#### T3 · Push pembayaran tidak pernah datang di APK

**BUG** · Build / konfigurasi · APK staging 0.1.11 · Push notification

- **Langkah:** Tutup aplikasi di APK staging, lalu bayar QRIS. Diulang dengan izin notifikasi dinyalakan.
- **Aktual:** Tidak ada notifikasi (2 dari 2). Aplikasi tidak pernah meminta izin notifikasi.
- **Seharusnya:** Notifikasi datang dalam hitungan detik saat aplikasi tertutup.
- **Dampak:** Pemilik tidak tahu ada uang masuk bila aplikasi tidak terbuka.
- **Penyebab:** APK dibuat tanpa google-services, sehingga firebaseConfigured bernilai false.
- **Saran:** Sertakan berkas google-services di build EAS, lalu uji ulang dengan APK baru.
- **Bukti:** Konfigurasi APK, 2 pembayaran

#### T4 · "Cari alamat" selalu gagal

**BUG** · Mobile · Live + mock · Pilih titik lokasi (daftar merchant, Tambah outlet)

- **Langkah:** Pilih di peta, cari "Sarinah Jakarta" atau "Kebon Jeruk".
- **Aktual:** Selalu galat (mock 2 kali, live 1 kali). Kata yang sama berhasil dari PC.
- **Seharusnya:** Hasil alamat tampil.
- **Dampak:** Merchant harus menggeser peta secara manual dari Monas. Ini juga membuat alamat tidak terisi otomatis.
- **Penyebab:** geocoding.ts:52 tidak mengirim User-Agent sendiri. Bawaan okhttp/4.12.0 dijawab 403 oleh Photon (dicoba dari PC), dan nilai yang sama tercatat di riwayat login server.
- **Saran:** Kirim User-Agent aplikasi, atau lewatkan pencarian melalui backend.
- **Bukti:** m-022, m-023, v-015

#### T5 · Transaksi lama praktis tidak bisa dicari

**UX** · Mobile + backend · Live · Riwayat Transaksi

- **Langkah:** Cari satu pembayaran yang lebih lama dari 30 hari.
- **Aktual:** Tidak ada pencarian nominal atau referensi, dan tidak ada tanggal bebas. 590 dari 1.238 pembayaran baru terlihat setelah melewati lebih dari 600 baris, 20 baris per "Muat Lebih Banyak".
- **Seharusnya:** Bisa mencari nominal atau referensi dan memilih tanggal.
- **Dampak:** Komplain pembeli tidak bisa dijawab. Tugas persona pemilik ini gagal sebagian.
- **Penyebab:** Filter hanya memakai RANGE_OPTIONS (transactions/index.tsx:71).
- **Saran:** Tambah rentang tanggal bebas dan pencarian nominal/referensi.
- **Bukti:** v-028, apk-riwayat

#### T6 · Pembayaran yang melewati tengah malam masuk ke hari yang salah

**BUG** · Backend · Live · Beranda, Riwayat Transaksi

- **Langkah:** Buat QR pukul 23.59, bayar pukul 00.00.
- **Aktual:** "Hari ini" tetap Rp0 dan pembayaran masuk 26 Des. Layar sukses menulis 00.00, daftar menulis 23.59.
- **Seharusnya:** Dihitung pada waktu lunas, dan jamnya sama di semua layar.
- **Dampak:** Omzet harian meleset untuk toko yang buka lewat tengah malam.
- **Penyebab:** Dugaan: rekap backend memakai createdAt, bukan waktu lunas.
- **Saran:** Pakai waktu lunas (WIB) di rekap dan daftar.
- **Bukti:** v-023, v-025, v-030

### Sedang

#### S1 · Pesan galat mentah berbahasa Inggris

**BUG** · Mobile · Live · Semua layar saat offline

- **Langkah:** Matikan jaringan, lalu buka Mode Kasir atau Produk & Stok.
- **Aktual:** "fetch failed: java.net.UnknownHostException: Unable to resolve host …", lengkap dengan nama server.
- **Seharusnya:** "Tidak ada koneksi internet. Coba lagi."
- **Dampak:** Pengguna tidak tahu harus berbuat apa.
- **Penyebab:** src/lib/errors.ts:4 meneruskan error.message.
- **Saran:** Petakan galat jaringan ke satu pesan Indonesia.
- **Bukti:** v-085, v-off-kasir, v-off-pos_products

#### S2 · Tidak ada tanda koneksi putus saat menunggu pembayaran

**UX** · Mobile · Live · QR pesanan (kasir)

- **Langkah:** Buka QR pesanan, matikan jaringan.
- **Aktual:** QR dan hitung mundur tetap berjalan seperti normal.
- **Seharusnya:** "Koneksi terputus, status belum diperbarui".
- **Dampak:** Kasir mengira pembeli belum membayar.
- **Penyebab:** Galat polling ditelan (kasir/order/[id].tsx).
- **Saran:** Tampilkan status koneksi dan tombol Cek pembayaran.
- **Bukti:** v-085

#### S3 · "Semua aman" tampil padahal data stok gagal dimuat

**BUG** · Mobile · Mock · Kasir (POS)

- **Langkah:** Buka Kasir (POS) saat permintaan stok gagal.
- **Aktual:** "Perlu perhatian · 0 … Tidak ada stok menipis", sedangkan Produk & Stok menunjukkan 2 produk menipis.
- **Seharusnya:** Tulis bahwa data stok gagal dimuat.
- **Dampak:** Pemilik tidak mengisi ulang stok. Pemicunya di sini ID outlet live yang tersimpan; gangguan jaringan diduga berdampak sama.
- **Penyebab:** pos-home.tsx mengganti galat dengan daftar kosong, dan baris 148 tidak memeriksanya.
- **Saran:** Tampilkan pesan gagal di bagian itu.
- **Bukti:** m-070, m-072

#### S4 · Tetap terblokir setelah QR penghambat dibatalkan

**BUG** · Mobile · Mock · Nonaktifkan outlet

- **Langkah:** Nonaktifkan outlet > Lihat 1 QR menunggu > batalkan > kembali.
- **Aktual:** Tetap "Belum bisa dinonaktifkan" dan tombol mati, sampai layar dibuka ulang.
- **Seharusnya:** Status diperbarui saat kembali.
- **Dampak:** Pengguna mengira pembatalannya gagal.
- **Penyebab:** Grup "sales" di lib/query-client.ts tidak memuat "outlets"; outlets/form.tsx tidak memuat ulang saat fokus.
- **Saran:** Muat ulang saat layar kembali terlihat.
- **Bukti:** m-088, m-089

#### S5 · Password lama yang salah masih ada di kolom

**BUG** · Mobile · Mock · Login setelah reset password

- **Langkah:** Salah password > Lupa password > selesai > ketik password baru.
- **Aktual:** Password baru tersambung di belakang yang lama, lalu "password salah".
- **Seharusnya:** Kolom kosong setelah reset.
- **Dampak:** Pengguna yang baru terkunci gagal masuk lagi.
- **Penyebab:** Dugaan: layar login tetap hidup di belakang alur reset.
- **Saran:** Kosongkan kolom saat kembali dari reset.
- **Bukti:** Dump layar

#### S6 · Diskon 150% diterima dan dihitung 100%

**BUG** · Mobile · Live · Ringkasan Pesanan

- **Langkah:** Diskon > Persen > 150.
- **Aktual:** Total Rp0, isian tetap 150, dan Tunai bisa dilanjutkan. Diskon rupiah berlebih ditolak dengan benar.
- **Seharusnya:** Ditolak dengan pesan seperti diskon rupiah.
- **Dampak:** Salah ketik 15 menjadi 150 membuat barang gratis.
- **Penyebab:** Math.min(value, 100) di kasir/checkout.tsx.
- **Saran:** Tolak nilai di atas 100.
- **Bukti:** v-131, v-132

#### S7 · SKU tidak dibuat otomatis

**BUG** · Backend · Live · Produk & Stok

- **Langkah:** Simpan produk dengan SKU kosong.
- **Aktual:** SKU tetap kosong (API: null), padahal form menulis "Dibuat otomatis jika kosong".
- **Seharusnya:** SKU terisi (PRD-02).
- **Dampak:** Pencarian SKU tidak berguna.
- **Penyebab:** Backend tidak membuat SKU; petunjuknya di pos/products/form.tsx:319.
- **Saran:** Buat di backend, atau hapus petunjuknya.
- **Bukti:** v-038, v-039

#### S8 · Hitungan stok menipis tidak lengkap (web S4)

**BUG** · Backend · Live · Produk & Stok

- **Langkah:** Bandingkan ringkasan dengan stok di API.
- **Aktual:** Tertulis 5, padahal 6 produk aktif habis. Produk tanpa batas minimum terlewat, produk nonaktif ikut dihitung.
- **Seharusnya:** Semua produk aktif yang habis dihitung.
- **Dampak:** Barang habis tidak ketahuan.
- **Penyebab:** Dugaan: /pos/stock/low hanya memeriksa batas minimum.
- **Saran:** Sertakan stok 0 dan abaikan produk nonaktif.
- **Bukti:** v-032

#### S9 · Refund tampil sebagai pengurang, padahal sudah dikeluarkan

**UX** · Mobile + mock · Live · Laporan, Penjualan

- **Langkah:** Laporan > Penjualan > 30 hari.
- **Aktual:** "Kotor … · diskon -… · refund -…" tidak menjumlah ke angka bersih. Angka bersihnya benar.
- **Seharusnya:** Rincian menjumlah ke angka bersih.
- **Dampak:** Pemilik mengira laporannya salah.
- **Penyebab:** sales-summary.tsx:91. Mock juga menghitung berbeda (mocks/pos.ts:1044).
- **Saran:** Pisahkan: "Refund Rp… (sudah tidak termasuk)".
- **Bukti:** v-052

#### S10 · "Transaksi hari ini" tidak menyebut hanya QRIS

**UX** · Mobile · Mock · Beranda

- **Langkah:** Bandingkan Beranda dengan Kasir (POS).
- **Aktual:** Beranda Rp67.000, Kasir (POS) Rp82.000 karena termasuk tunai.
- **Seharusnya:** Label "QRIS hari ini". Perhitungannya sendiri disengaja (BC-40).
- **Dampak:** Omzet disangka lebih kecil.
- **Penyebab:** home.tsx:195.
- **Saran:** Ganti label.
- **Bukti:** m-100, m-101

#### S11 · "Transaksi terakhir" hanya menulis jam

**BUG** · Mobile · Live · Beranda

- **Langkah:** Buka Beranda di hari tanpa transaksi.
- **Aktual:** "13:21" ternyata 24 Des, sedangkan ringkasan hari ini Rp0.
- **Seharusnya:** Tampilkan tanggal bila bukan hari ini.
- **Dampak:** Transaksi lama disangka baru masuk.
- **Penyebab:** payment-row.tsx:28 hanya memakai timeWib.
- **Saran:** Tambahkan tanggal.
- **Bukti:** v-001

#### S12 · Peringatan settlement gagal tidak mengantar ke masalahnya

**UX** · Mobile · Mock · Beranda dan Riwayat Settlement

- **Langkah:** Beranda > Settlement.
- **Aktual:** "4 settlement gagal" tidak bisa diketuk dan kegagalannya ada di tab Kemarin. Dana yang sama tampil berulang (88, 133, 253, 253 ribu) sehingga terbaca Rp727.000.
- **Seharusnya:** Ketuk langsung ke daftar gagal, dan dana terbawa diberi keterangan.
- **Dampak:** Pemilik panik atau salah hitung.
- **Penyebab:** home.tsx menghitung failedRecent tanpa tautan.
- **Saran:** Jadikan tautan dan tulis "dibawa ke jadwal berikutnya".
- **Bukti:** m-036, m-040, m-042

#### S13 · Setelah pukul 20.00 tidak jelas kapan dana cair

**UX** · Mobile · Mock · Beranda dan Riwayat Settlement

- **Langkah:** Buka tab Settlement pukul 23.49.
- **Aktual:** Semua jadwal tercentang. "Hari ini" berisi jadwal besok tanpa tanggal, dan settlement hari ini tidak ada.
- **Seharusnya:** "Cair besok, 08.00".
- **Dampak:** Pertanyaan utama pemilik tidak terjawab di layar.
- **Penyebab:** Belum diperiksa.
- **Saran:** Tulis tanggal pencairan berikutnya.
- **Bukti:** m-036, m-037, m-038

#### S14 · Pilihan outlet tidak konsisten antarmenu

**UX** · Mobile · Live · Kasir, Produk, Kategori, QRIS

- **Langkah:** Pilih outlet di QRIS atau Mode Kasir, lalu buka Produk atau Kategori.
- **Aktual:** Kembali ke outlet utama. Dari "Semua outlet", QRIS diam-diam memakai outlet utama.
- **Seharusnya:** Outlet terakhir dipakai di semua menu, atau pengguna diminta memilih.
- **Dampak:** Produk atau uang masuk ke outlet yang salah.
- **Penyebab:** Belum diperiksa.
- **Saran:** Satukan sumber pilihan outlet.
- **Bukti:** v-017, v-031, link-pos_categories

#### S15 · Kode outlet terisi dari sesi lain, pesannya tidak menunjuk kolom

**UX** · Mobile · Live · Login kasir

- **Langkah:** Login kasir outlet lain di HP yang sama.
- **Aktual:** Kolom berisi zk83-01, dan pesan gagalnya umum. Dialog akun kasir baru juga tidak menyebut kode outlet (CSH-01).
- **Seharusnya:** Kode outlet tampil di dialog akun baru, dan pesan menyebut kode outlet.
- **Dampak:** Kasir baru gagal masuk di hari pertama.
- **Penyebab:** login.tsx:27 mengambil nilai dari device-store.
- **Saran:** Tampilkan kode outlet di dialog, beserta tombol Bagikan.
- **Bukti:** v-058

#### S16 · Jam terpotong dan tidak ada total tunai

**UX** · Mobile · Live · Riwayat kasir

- **Langkah:** Buka Riwayat dari Mode Kasir.
- **Aktual:** "27 Des 2026 · ...". Ringkasan hanya merinci QRIS.
- **Seharusnya:** Jam terlihat, tunai dan QRIS dirinci.
- **Dampak:** Struk sulit dicari dan laci sulit dicocokkan.
- **Penyebab:** order-row.tsx.
- **Saran:** Tampilkan jam lebih dulu, dan tambah total tunai.
- **Bukti:** v-074, v-082

#### S17 · Tampil seperti bukti bayar

**UX** · Mobile · Live · Pesanan dibatalkan

- **Langkah:** Batalkan pesanan QRIS.
- **Aktual:** Struk lengkap dengan barcode dan "Terima kasih sudah berbelanja".
- **Seharusnya:** Tanda DIBATALKAN yang jelas, tanpa ucapan terima kasih.
- **Dampak:** Bisa disalahgunakan sebagai bukti bayar.
- **Penyebab:** kasir/order/[id].tsx.
- **Saran:** Ganti dengan ringkasan pembatalan.
- **Bukti:** v-087

#### S18 · Alamat tidak terisi dari peta dan pesannya tersembunyi

**BUG** · Mobile · Mock · Alamat usaha (daftar merchant)

- **Langkah:** Pilih titik > Pakai titik ini.
- **Aktual:** Alamat kosong. Keterangannya ada di bawah layar, tertutup tombol Lanjut.
- **Seharusnya:** Alamat terisi, atau pesan tampil di dekat kolom.
- **Dampak:** Pengguna mengira tombolnya rusak.
- **Penyebab:** address.tsx:104 menelan galat reverseGeocode; pesannya di baris 203. Diduga satu akar dengan pencarian alamat.
- **Saran:** Pindahkan pesan ke bawah kolom alamat.
- **Bukti:** m-026

#### S19 · Alamat dan titik peta boleh tidak cocok

**UX** · Mobile · Mock · Alamat usaha, Ringkasan

- **Langkah:** Isi alamat Tebet, pilih titik di Monas, lalu kirim.
- **Aktual:** Diterima. Titiknya tidak tampil di ringkasan.
- **Seharusnya:** Peringatan, dan titik terlihat di ringkasan.
- **Dampak:** Pengajuan bisa ditolak karena lokasi salah.
- **Penyebab:** Belum diperiksa.
- **Saran:** Tampilkan peta kecil di ringkasan.
- **Bukti:** m-026, m-030

#### S20 · Form kosong hanya menandai satu kolom

**BUG** · Mobile · Live · Tambah outlet

- **Langkah:** Kirim form kosong.
- **Aktual:** Hanya "Rekening pencairan" yang ditandai.
- **Seharusnya:** Semua kolom wajib ditandai sekaligus.
- **Dampak:** Pengguna memperbaiki satu per satu.
- **Penyebab:** outlets/form.tsx, submit() berhenti di galat pertama.
- **Saran:** Kumpulkan semua galat.
- **Bukti:** v-006

#### S21 · Kota hanya 5 pilihan

**UX** · Backend / data · Live · Tambah outlet

- **Langkah:** Buka pilihan kota.
- **Aktual:** Jakarta, Bandung, Denpasar, Medan, Surabaya.
- **Seharusnya:** Semua kota/kabupaten, dengan pencarian.
- **Dampak:** Merchant kota lain tidak bisa menambah outlet dengan data benar.
- **Penyebab:** Daftar dari master kota di backend.
- **Saran:** Lengkapi datanya.
- **Bukti:** v-008

#### S22 · Unduh dan Bagikan menghasilkan SVG

**UX** · Mobile · Live · QRIS Statis

- **Langkah:** QRIS > Unduh atau Bagikan.
- **Aktual:** Berkas .svg, yang umumnya tidak dikenali Galeri. Unduh meminta memilih folder. PDF tersedia, tetapi tertutup footer.
- **Seharusnya:** Gambar PNG langsung ke Galeri.
- **Dampak:** QR sulit dikirim atau dicetak pedagang awam. Membuka berkasnya di aplikasi lain belum diuji.
- **Penyebab:** export-qr.ts:9 (di `414c7fd`).
- **Status `f5ec48e`:** diperbaiki sebagian. Berkas sudah PNG dan tombol PDF tidak lagi berbagi layar dengan footer; pemilihan folder masih ada. Dipastikan di HP; sisa masalahnya setara Rendah.
- **Saran:** Simpan langsung ke Galeri, tampilkan pesan berhasil, dan pakai nama outlet di nama berkas.
- **Bukti:** v-144, v-145

#### S23 · Catatan hilang setelah pembayaran selesai (web R24)

**BUG** · Backend · Live · Detail transaksi

- **Langkah:** Buat QR dengan catatan, lalu bayar.
- **Aktual:** "QA Mobile 1" tidak tampil lagi.
- **Seharusnya:** Catatan tetap ada.
- **Dampak:** Pembayaran sulit dikenali.
- **Penyebab:** Backend.
- **Saran:** Simpan dan kirim catatan di detail.
- **Bukti:** v-022, v-030

#### S24 · Data teknis tampil atau konteks hilang (stok: web R8)

**BUG** · Backend · Live · Detail Produk, Detail Kasir, Notifikasi

- **Langkah:** Buka riwayat stok, riwayat login kasir, dan notifikasi.
- **Aktual:** Riwayat stok menulis UUID, riwayat login menulis "okhttp/4.12.0" dan IP, notifikasi tidak menyebut outlet (NOTIF-03).
- **Seharusnya:** Nama orang, nama perangkat, dan nama outlet.
- **Dampak:** Perubahan stok dan login mencurigakan tidak bisa dikenali.
- **Penyebab:** Backend mengirim ID mentah; aplikasi tidak mengirim nama perangkat.
- **Saran:** Kirim nama pengguna, model HP, dan outlet.
- **Bukti:** v-039, v-112, v-091

#### S25 · Koreksi otomatis mengubah nama produk

**BUG** · Mobile · Live · Tambah Produk

- **Langkah:** Ketik "QA Teh Mobile".
- **Aktual:** Tersimpan "QA The Mobile".
- **Seharusnya:** Nama sesuai ketikan.
- **Dampak:** Nama salah tampil di struk.
- **Penyebab:** form.tsx tidak mengatur autoCorrect.
- **Saran:** Matikan autoCorrect di nama produk.
- **Bukti:** v-044, v-045

#### S26 · Kategori sudah terisi sebelum dipilih

**UX** · Mobile · Live · Tambah Produk

- **Langkah:** Buka Tambah Produk.
- **Aktual:** Langsung "Camilan".
- **Seharusnya:** Kosong dan wajib dipilih.
- **Dampak:** Produk masuk kategori yang salah.
- **Penyebab:** Belum diperiksa.
- **Saran:** Mulai dari "Pilih kategori".
- **Bukti:** v-033

#### S27 · Informasi penting tidak ditandai

**UX** · Mobile · Live · Stok outlet, Detail outlet

- **Langkah:** Buka Stok di Mode Kasir dan Detail outlet.
- **Aktual:** Stok 0 tampil sama dengan stok aman. Peta outlet hanya gambar hiasan, tetapi ditulis "Tersimpan di peta".
- **Seharusnya:** "Habis" diberi tanda, dan titik asli bisa dilihat.
- **Dampak:** Barang habis dan lokasi salah terlewat.
- **Penyebab:** cashier-stock.tsx; peta belum diperiksa.
- **Saran:** Beri label Habis dan tampilkan peta asli.
- **Bukti:** v-075, v-110

#### S28 · Keterangan kurang jelas di saat penting

**UX** · Mobile · Live + mock · Detail transaksi, Ringkasan pengajuan, Revisi

- **Langkah:** Buka ketiga layar.
- **Aktual:** "Sebutkan kode ini" tidak menunjuk kode yang mana. S&K bukan tautan dan tarif MDR tidak disebut. Revisi tidak punya tombol kembali atau foto lama.
- **Seharusnya:** Satu kode ditonjolkan, S&K bisa dibuka, MDR ditulis.
- **Dampak:** Pengguna menyetujui tanpa tahu biayanya.
- **Penyebab:** review.tsx (T-19 di audit lama); lainnya belum diperiksa.
- **Saran:** Perbaiki teks dan tambah tautan.
- **Bukti:** v-030, m-030, m-033

#### S29 · Suara pembayaran mati sejak awal

**UX** · Mobile · Mock · Notifikasi Pembayaran

- **Langkah:** Akun > Notifikasi pembayaran.
- **Aktual:** Suara mati, dan aplikasi tidak pernah menawarkannya.
- **Seharusnya:** Ditawarkan saat pertama menerima pembayaran.
- **Dampak:** Kasir di tempat ramai harus terus melihat layar.
- **Penyebab:** payment-voice-store.ts:15 (enabled: false).
- **Saran:** Tawarkan sekali setelah pembayaran pertama.
- **Bukti:** m-116

#### S30 · Nominal terbelah dua baris

**UI** · Mobile · Live · Settlement, font 2.0

- **Langkah:** Ukuran font HP 2.0, buka Settlement.
- **Aktual:** "Rp18.50" lalu "0" di baris berikutnya. Mulai 1.3, "menunggu" juga terpotong.
- **Seharusnya:** Nominal tidak pernah terbelah.
- **Dampak:** Rp18.500 terbaca Rp1.850.
- **Penyebab:** Belum diperiksa.
- **Saran:** Kecilkan otomatis (adjustsFontSizeToFit).
- **Bukti:** f20-settlements, f13-settlements, d360-settlements

#### S31 · Kontras teks terlalu rendah, dan memburuk

**UI** · Mobile · Hitungan tema · Semua tautan oranye

- **Langkah:** Hitung dari src/theme/index.ts.
- **Aktual:** #FF8500 di putih 2,44:1. Audit lama mencatat tautan #B4500A 5,13:1 (lulus). Tab kategori kasir 2,88:1, placeholder 2,65:1.
- **Seharusnya:** Minimal 4,5:1.
- **Dampak:** Aksi penting (Batalkan QR, Lupa password, Ganti) sulit dibaca di luar ruangan.
- **Penyebab:** src/theme/index.ts (X-1, T-21 di audit lama).
- **Saran:** Pakai lagi oranye tua untuk teks.
- **Bukti:** Hitungan, v-136

#### S32 · Banyak area sentuh di bawah 48dp

**UI** · Mobile · Live · Umum, Mode Kasir

- **Langkah:** Baca ukuran dari dump layar.
- **Aktual:** Tombol kurangi 26dp (bila meleset, barang bertambah), pemilih outlet 36dp, tab 38dp, filter 40dp, tombol kepala layar 44dp.
- **Seharusnya:** Minimal 48dp.
- **Dampak:** Salah ketuk saat melayani cepat.
- **Penyebab:** hitSlop di kode bisa memperluas sebagian (X-2, T-22 di audit lama).
- **Saran:** Perbesar tombol kurangi lebih dulu.
- **Bukti:** v-063

### Rendah

| ID | Jenis | Layar | Temuan | Bukti |
|---|---|---|---|---|
| R1 | UX | Data rekening | Ketentuan memakai bahasa internal ("simulasi yang didaftarkan admin"). Back Android tidak menutup dialognya. "+62" tampak seperti menu | m-002, m-003 |
| R2 | UX | Titik lokasi | "… dikirim ke Photon" tidak dipahami orang awam | m-021 |
| R3 | UI | Titik lokasi | Setelah izin ditolak, pemberitahuan menutupi tombol "+", padahal tombol utama meminta "Perbesar peta dulu" | m-109 |
| R4 | UX | Daftar merchant | Satu langkah penuh untuk satu-satunya pilihan aktif (QRIS) | m-010 |
| R5 | UX | Daftar merchant | Tombol Lanjut kadang mati tanpa alasan, kadang aktif dengan pesan. **Selesai di `f5ec48e`** | m-002, m-013 |
| R6 | UI | Kategori usaha | Kode MCC tampil tanpa penjelasan, nama huruf besar semua | m-016 |
| R7 | UX | Alamat usaha | Melepas centang "Gunakan alamat KTP" tidak mengosongkan isian | m-026 |
| R8 | UI | Foto dokumen | Tombol galeri hanya ikon, dan nama berkas UUID ditampilkan | m-027, m-112 |
| R9 | UX | Verifikasi wajah | Bingkai kosong tanpa kamera tetap meminta "Kedipkan mata perlahan" | m-114 |
| R10 | UX | OTP | Tiga layar, tiga perilaku: kode salah hanya dikosongkan di Lupa password, dan tampilannya berbeda-beda | m-009, m-057, m-090 |
| R11 | UX | Login | Terkunci 15 menit di kesalahan ke-5 tanpa peringatan. Dialog tidak menyebut Lupa password membuka kunci | m-052 |
| R12 | UI | Beranda, Settlement | Jam ditulis 08:00 dan 08.00. Grafik membulatkan Rp1.500 menjadi "2rb" | m-036, m-038, v-091 |
| R13 | UI | Settlement | "Rp304.000 menunggu" melewati margin kanan | m-038 |
| R14 | UI | Tambah outlet | "Kosongkan isian" menggeser form saat mulai mengetik, tanpa konfirmasi | v-007, v-014 |
| R15 | UX | Tambah outlet | Istilah tidak seragam: titik lokasi/koordinat, settlement/pencairan | v-004 |
| R16 | UI | Stok masuk | Kolom jumlah tampak aktif, tetapi keyboard tidak muncul | v-040 |
| R17 | UX | Akun kasir baru | Kata sandi awal 22 karakter acak tanpa tombol Bagikan. Outlet tidak terisi dari filter | v-048 |
| R18 | UX | Mode Kasir | Pencarian lama tetap menyaring setelah "Transaksi baru". Produk habis tampil paling atas | v-061, v-071 |
| R19 | UX | Mode Kasir | Produk tanpa foto memakai kotak besar, hanya 4 produk per layar | m-103 |
| R20 | UX | QR pesanan | Nama QRIS ("Wargis") tidak ditulis, pembeli bisa ragu | v-072 |
| R21 | UX | Mode Kasir | Kasir keluar tanpa konfirmasi saat QR ditunggu. Login kembali ke tab Pemilik | v-089 |
| R22 | UX | Banner pembayaran | Menutupi tombol kembali dan judul selama 5 detik | v-101, m-120 |
| R23 | UI | Beranda, Laporan, Kasir | Label menu dan tab terpotong di font 1.3 dan 2.0 (T-17, X-3 di audit lama) | f13-home, f20-reports, f20-kasir |
| R24 | UI | Beranda | Baris transaksi terakhir adalah tombol tanpa label pembaca layar (perlu TalkBack) | Dump layar |
| R25 | UI | Dialog konfirmasi | "Buang" dan "Batalkan" memakai warna aksi utama, bukan merah | v-086, v-122 |
| R26 | UX | Pindai QR pelanggan | Nominal tanpa titik ribuan, batas minimal tidak ditulis. **Selesai di `f5ec48e`** | v-138 |
| R27 | UX | Pindai QR pelanggan | Back Android meninggalkan layar, panah kembali hanya menutup pemindai | v-142, v-150 |
| R28 | UX | QR kedaluwarsa | "Pelanggan tidak bisa membayar QR ini lagi" tidak tepat, pembayaran telat tetap diterima server | v-136 |
| R29 | UX | Tambah Produk | Autofill Google bisa menampilkan nomor HP di kolom harga | Dump layar |
| R30 | UX | Tambah Produk | Harga lebih dari 9 digit dipotong diam-diam | m-078 |
| R31 | BUG | QRIS, tab Nominal | Pindah tab sesaat setelah "Buat QR": QR tetap dibuat tanpa ditampilkan, lalu tab Nominal kembali Rp0 tanpa pesan. QR masih bisa dibuka dari Beranda (live, 1 kali). Tab tidak dikunci saat memproses (`qris.tsx:54`) | u-046, u-047, u-048 |
| R32 | UX | QRIS, tab Pindai QR | Nominal dari tab Nominal tidak terbawa, dan nominal di Pindai QR hilang saat pindah tab | Dump layar |

### Tidak konsisten

Satu angka hilang saat mengetik cepat tepat setelah kolom difokuskan, 3 kali (1000 menjadi 100, 5000 menjadi 50, OTP 123456 menjadi 13456). Diulang 11 kali tidak terjadi lagi. Pada uji ulang terjadi sekali lagi di Nomor HP (712345 menjadi 75). Bisa jadi efek alat uji; coba dengan jari di kolom nominal.

Tombol "Lihat Detail Transaksi" di layar sukses sekali tidak bereaksi, lalu berhasil pada percobaan kedua.

### Keputusan yang disengaja (bukan temuan)

- Bawaan filter Riwayat "Berhasil" (QR-10). Akibatnya pada K1 tetap perlu ditangani.
- Tombol Keluar selalu terlihat di Mode Kasir (POS-16).
- Uang masuk di Beranda hanya menghitung QRIS (BC-40); yang dinilai labelnya.

### Perbandingan dengan audit lama

- **Sudah beres:** uang tunai tersambung ke total (T-5), X Mode Kasir perlu berkali-kali (T-6), QR menunggu tidak bisa dibuka lagi (T-1), galat tertutup keyboard (T-12), form produk hilang tanpa konfirmasi (T-13).
- **Sebagian:** keluar kasir tanpa konfirmasi (T-7), sekarang bertanya hanya bila keranjang berisi.
- **Masih ada:** area sentuh, teks besar, S&K bukan tautan. **Memburuk:** kontras tautan oranye.

## 5. Yang sudah baik

- Tap ganda pada Bayar, Buat QR, Simpan stok, dan Refund hanya menghasilkan satu aksi.
- Callback gagal, ganda, dan nominal tidak cocok tidak pernah melunasi tagihan secara keliru.
- Batal dan refund mengembalikan stok. Laporan 30 hari dan settlement berikutnya cocok dengan API.
- Lima layar pemilik tertutup bagi kasir. Setelah logout, back dan deep link tetap aman.
- Sesi bertahan setelah aplikasi ditutup paksa, dan daftar yang sudah termuat tetap tampil saat offline.
- Layar tunai: uang pas, nominal cepat, dan kembalian langsung terlihat. Enam ketukan sampai transaksi berikutnya.
- Penolakan izin kamera selalu memberi jalan ke Pengaturan.
- Nonaktifkan outlet dan POS menjelaskan akibatnya sebelum dilakukan.
- APK: buka dingin 0,54-0,69 detik, gulir Riwayat 0,34% frame tersendat.

## 6. Yang tidak teruji

| Hal | Alasan |
|---|---|
| Kamera membaca QR CPM asli | Butuh tangan untuk mengarahkan kamera |
| Push di APK | APK tanpa Firebase (T3) |
| Suara dan pembacaan nominal | Tidak bisa didengar lewat adb |
| TalkBack | Hanya label dari dump layar yang diperiksa |
| Paket di live dan APK | Dimatikan di `.env`. Di APK, opsinya tidak terlihat walau profil staging menyalakannya (web T3). Alur diuji di mock |
| Salin katalog, nonaktif POS/outlet, ganti password pemilik, kirim pengajuan di live | Dilarang untuk data live |
| OTP email di live | Tidak ada akses ke kotak masuk |
| iOS dan tablet | Tidak ada perangkat |
| Sebagian form baru di `f5ec48e` | Reset password, persetujuan, revisi, KTP, OTP outlet, dan pindah outlet kasir hanya diperiksa lewat kode |

**Daftar cek manual**

- [ ] Pindai QR CPM dari HP lain: berhasil, ditolak, dan QR bukan QRIS. Perhatikan juga letak tombol "Proses pembayaran" di bawah kamera.
- [ ] Nyalakan Suara, bayar QRIS, dengarkan nominalnya.
- [ ] Dengan TalkBack: Beranda, satu transaksi tunai, dan layar QR.
- [ ] Pasang APK baru yang memuat Firebase, tutup aplikasi, lalu bayar.
- [ ] Kirim berkas dari Unduh/Bagikan QRIS ke WhatsApp dan buka di HP lain.
- [ ] Unggah foto produk dan pilih PDF di foto dokumen.
- [ ] Ketik nominal dengan cepat memakai jari di Terima Pembayaran.

### Data uji yang tertinggal di live (Waring kemanggisan)

- Produk "QA Kopi Mobile" (stok 15) dan "QA The Mobile" (stok 4).
- Akun kasir "QA Kasir Mobile", masih aktif.
- Pesanan TRX-20261227-0001 (tunai Rp4.000, direfund), -0002 (QRIS Rp1.500), -0003 (QRIS Rp2.500, dibatalkan).
- QRIS berhasil: Rp15.000, dan 5 kali Rp1.000 (satu dari uji ulang 27 Des 12.55).
- Perlu ditinjau: Rp2.500, Rp2.000, Rp1.000. Satu QR Rp1.000 kedaluwarsa.
- Satu permintaan OTP outlet, dibatalkan.

Tagihan Rp28 di Warung Budi (26 Des 23.56) bukan dari pengujian ini.
