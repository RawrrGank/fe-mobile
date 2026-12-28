# Laporan QA Mobile: wondr merchant (Android)

Diuji di HP 26-27 Desember 2026 pada `main` @ `414c7fd`. Bagian yang berubah diuji ulang di HP pada 27 Desember 2026 dengan `f5ec48e`. Perubahan sampai `ab69fa6` (27 Desember 2026) diperiksa **lewat kode dan unit test saja**, belum di HP. Penyebab temuan Kritis, Tinggi, dan Sedang dicocokkan ulang dengan kode mobile `ab69fa6` dan backend `ac5c37f`; hasilnya ada di bagian 1. Perbaikan pertama sudah masuk di `abc3137` (PR #37); lihat **Status perbaikan**. Nomor baris di bagian 4 mengacu ke `ab69fa6`, sebelum perbaikan.

## 1. Ringkasan

Alur utama berjalan: terima QRIS, jual tunai, kelola produk, dan akun kasir selesai tanpa crash, ANR, atau galat JS. Risiko terbesar ada pada **uang yang tidak terlihat atau salah dibaca**, bukan pada kestabilan. Aplikasi belum siap dirilis sebelum temuan Kritis dan Tinggi selesai.

| Tingkat | BUG | UI | UX | Jumlah |
|---|---|---|---|---|
| Kritis | 2 | 0 | 0 | 2 |
| Tinggi | 4 | 0 | 2 | 6 |
| Sedang | 13 | 3 | 16 | 32 |
| Rendah | 1 | 11 | 19 | 31 |
| **Total** | 20 | 14 | 37 | **71** |

Jumlah di atas adalah temuan yang masih terbuka. R5 dan R26 sudah selesai, sedangkan R31, R32, dan R33 baru. Temuan yang sudah ditangani di kode tetap dihitung terbuka sampai diuji di HP: T1 (sebagian) dan R31 di `ab69fa6`, 12 temuan di `abc3137` (K1 dan S28 baru sebagian), serta 14 temuan di `fix/qa-kasir-form-tampilan` (T2, S7, dan S27 baru sebagian).

**Lima prioritas**

1. **K1**: beri tahu pemilik saat ada pembayaran yang masuk setelah QR berakhir. Aplikasi dan backend selesai, tinggal uji notifikasinya di HP.
2. **T1**: pesanan dan stok ikut tercatat saat Pindai QR. Selesai di kode, tinggal diuji di HP dengan API live.
3. **K2**: betulkan "Total settlement terakhir". Selesai di kode, tinggal dicocokkan dengan API di HP.
4. **T2**: cegah salin katalog dari outlet kosong. Aplikasi dan backend selesai dan sudah ter-deploy, tinggal uji penolakan dari outlet kosong.
5. **T3**: buat pengirim push di backend, lalu APK dengan Firebase.

### Status setelah backend #38 dan #39 ter-deploy (28 Desember 2026)

Bagian ini menggantikan status K1, S7, S23, S24, dan T2 di tabel-tabel di bawah. Jumlah temuan terbuka tidak diubah, karena penutupannya tetap menunggu uji di HP.

| ID | Status di kode | Yang berubah | Sudah dicek |
|---|---|---|---|
| K1 | Selesai | Backend mengirim outlet, notifikasi, sebab, dan pembayaran asal. Detail menyebut sebabnya (dibayar setelah QR berakhir, nominal berbeda, atau QR sudah pernah dibayar) dan memberi tautan ke pembayaran asal | Outlet terisi: emulator (API asli). Sebab dan tautan: unit test. **Notifikasi belum diuji** |
| S7 | Selesai | Backend membuat SKU saat produk ditambah tanpa SKU. Petunjuk "Dibuat otomatis jika kosong" tampil lagi, hanya saat menambah. Produk lama tanpa SKU tidak diisi saat diubah | Unit test. **SKU otomatis belum diuji dengan API asli** |
| S23 | Selesai | Catatan tampil di detail pembayaran, juga setelah lunas | Unit test |
| S24 | Sebagian | Riwayat stok menulis nama pelaku atau "Sistem", tanpa UUID. Backend menyebut outlet di notifikasi pembayaran. **Sisa: nama perangkat di riwayat login kasir**, yang masih berisi User-Agent bawaan | Unit test |
| T2 | Selesai | Backend menolak sumber tanpa produk aktif | **Penolakan belum diuji dengan API asli** |

**Hasil uji emulator dengan API asli:** K1 (outlet terisi), S6, S8, S9, dan S17 terbukti jalan.

**Temuan tambahan:** penjualan di riwayat stok tertulis "−-1", karena server mengirim jumlah negatif dan aplikasi menambah tanda minus lagi. Sudah dibetulkan, dan data mock disamakan dengan server (unit test).

### Status perbaikan `abc3137` (27 Desember 2026)

Berisi 10 temuan yang selesai di kode dan 2 yang selesai sebagian. Typecheck, lint, dan 1.334 unit test lolos. **Belum ada yang diuji di HP dengan API live**, jadi belum ada yang ditutup.

| ID | Status di kode | Yang berubah | Sudah dicek |
|---|---|---|---|
| K1 | Sebagian | Baris "Perlu ditinjau (n)" di Beranda dan di atas Riwayat, juga saat satu outlet dipilih. Teksnya benar untuk semua sebab. **Sisa: backend** (notifikasi, outlet, sebab, dan pembayaran asal) | Unit test, browser (mock) |
| K2 | Selesai | Semua jadwal pada tanggal yang sama dijumlahkan | Unit test, browser (mock) |
| S1 | Selesai | Pesan "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.", tanpa nama server | Unit test, emulator (login, mode pesawat) |
| S2 | Selesai | "Koneksi terputus, status belum diperbarui." di QR pesanan dan QR pemilik setelah polling gagal beruntun; hilang sendiri | Unit test |
| S3 | Selesai | Stok atau kasir yang gagal dimuat ditulis gagal, dengan "Coba lagi". "Semua aman" hanya tampil bila keduanya termuat | Unit test |
| S4 | Selesai | Form Nonaktifkan outlet memeriksa ulang saat kembali, isian tidak hilang | Unit test |
| S10 | Selesai | Label menjadi "QRIS hari ini" | Unit test, browser (mock) |
| S11 | Selesai | Tanggal ditulis bila transaksinya bukan hari ini | Unit test, browser (mock) |
| S12 | Selesai | Pemberitahuan gagal bisa diketuk dan membuka hari yang gagal, dengan keterangan dana ikut jadwal berikutnya | Unit test, emulator (mock) |
| S13 | Selesai | Ditulis "besok, 08.00 WIB". Jadwal hari ini tetap menunjukkan hasilnya | Unit test, browser (mock) |
| S28 | Sebagian | Satu kode ditonjolkan dan kalimat bantuan menyebut namanya. Tarif MDR tampil sebelum persetujuan bisa dicentang. **Sisa: URL naskah S&K dari PM/legal; tautannya sudah siap** | Unit test, browser (mock) |
| S30 | Selesai | Nominal di ringkasan tetap satu baris, dan di Jadwal settlement tidak keluar dari tepi layar | Emulator (360dp, font 2.0) |

**Temuan baru:** R33, di Login dengan font 2.0.

### Status perbaikan T1 dan T2 (28 Desember 2026)

**Belum diuji di HP dengan API live**, jadi keduanya tetap dihitung terbuka.

| ID | Status di kode | Yang berubah | Sudah dicek |
|---|---|---|---|
| T1 | Selesai (`fix/checkout-pindai-qr`) | Pindai QR di checkout memakai `/pos/orders/checkout/cpm`. Order, stok, dan Riwayat Kasir tercatat. Bila hasil belum pasti, semua cara bayar terkunci sampai statusnya dicek | Unit test |
| T2 | Selesai (backend `fix/salin-katalog-sumber-kosong`) | Backend menolak sumber tanpa produk aktif dengan 422 sebelum katalog tujuan disentuh. Sisi aplikasi sudah selesai sebelumnya | Uji logika dengan repository tiruan; tes integrasi belum dijalankan |

### Status perbaikan `fix/qa-kasir-form-tampilan` (27 Desember 2026)

Berisi 11 temuan yang selesai di kode dan 3 yang selesai sebagian. **Belum ada yang diuji di HP dengan API live**, jadi belum ada yang ditutup. Browser berarti data mock dengan lebar 360px dan ukuran font biasa.

| ID | Status di kode | Yang berubah | Sudah dicek |
|---|---|---|---|
| T2 | Sebagian | Tiap outlet sumber menampilkan jumlah produk aktif, dan yang kosong tidak bisa dipilih. Konfirmasi akhir menyebut jumlah produk di kedua sisi. **Sisa: backend menolak sumber kosong** | Unit test, browser |
| S5 | Selesai | Password di Login dikosongkan saat layar ditinggalkan, email tetap | Unit test |
| S6 | Selesai | Diskon di atas 100% diberi galat dan mematikan semua tombol bayar | Unit test, browser |
| S7 | Sebagian | Petunjuk "Dibuat otomatis jika kosong" dihapus. **Sisa: backend membuat SKU** | Unit test |
| S9 | Selesai | "Kotor − diskon = bersih", refund ditulis terpisah "(sudah tidak termasuk)" | Unit test, browser (tanpa refund) |
| S15 | Selesai | Kode outlet dan tombol Bagikan di akun kasir baru dan reset password, dengan peringatan. Login menandai kode dari login terakhir, dan pesan gagal menunjuk kode outlet | Unit test, browser (akun baru) |
| S16 | Selesai | Jam ditulis sebelum metode dan outlet, dan baris yang panjang turun ke baris kedua. Riwayat kasir merinci Tunai dan QRIS | Unit test, browser, emulator (360dp, font 1.3) |
| S17 | Selesai | Pesanan yang belum lunas ditandai BELUM DIBAYAR, DIBATALKAN, atau KEDALUWARSA, tanpa barcode dan ucapan terima kasih, dan tidak bisa dibagikan. Struk refund bertanda DIREFUND, juga saat dicetak ulang | Unit test, browser (menunggu) |
| S20 | Selesai | Semua kolom wajib di form outlet ditandai sekaligus, dan galat server ditaruh di kolomnya | Unit test, browser |
| S25 | Selesai | Koreksi otomatis dimatikan untuk nama produk, kategori, outlet, dan QRIS | Unit test (nama produk) |
| S26 | Selesai | Kategori kosong saat form dibuka dan wajib dipilih | Unit test |
| S27 | Sebagian | "Habis" tampil di stok kasir. **Sisa: peta** | Unit test |
| S31 | Selesai | Warna tautan, tab aktif, dan placeholder digelapkan sampai minimal 4,5:1 | Unit test (rasio), browser |
| S32 | Selesai | Tombol kurangi/tambah, tab, filter, dan ikon header minimal 48dp | Unit test (stepper), browser |

R33 (Rendah) juga ditangani: baris daftar di Login turun ke baris baru bila tidak muat. Sudah dicek di emulator (360dp, font 2.0).

**Riwayat PR:** #36 ter-merge saat CI-nya gagal, sehingga OTA-nya tidak terbit. Penyebabnya satu tes baru (S4) yang memeriksa layar sebelum selesai diperbarui, bukan kode aplikasi. #36 dibatalkan lewat #38, lalu dipasang kembali lewat #37 dengan tes yang sudah dibetulkan. OTA #37 terbit di channel `preview` (data mock). **APK staging tidak menerimanya**, jadi uji dengan API live perlu APK staging baru.

### Verifikasi kode (27 Desember 2026)

K1-K2, T1-T6, dan S1-S32 dicocokkan dengan kode mobile `ab69fa6` dan backend `ac5c37f` (`main`). Typecheck lolos dan 1.312 unit test lulus. Tidak ada yang diuji ulang di HP, dan versi backend yang aktif di staging tidak bisa dipastikan. Temuan Rendah hanya diperiksa sebagian.

**Hasil:** semua 40 temuan masih ada di kode (T1, S14, dan S22 tinggal sebagian), tidak ada yang gugur. Tingkat dan jumlahnya tetap. Yang dikoreksi:

| ID | Sebelumnya tertulis | Menurut kode |
|---|---|---|
| T1 | Server belum bisa mengaitkan CPM ke pesanan | Sudah bisa sejak 23 Des 2026; mobile yang belum memakainya |
| T3 | Cukup APK dengan Firebase | Backend juga belum punya endpoint perangkat dan pengirim push |
| T2 | Backend belum dipastikan | Backend tidak menolak sumber kosong |
| T6, S5, S8 | Dugaan | Terbukti |
| T6, S24 | Backend saja | Mobile juga perlu diubah |
| S13, S14, S19, S26, S30 | Belum diperiksa | Penyebab ditemukan |
| S15 | Pesan gagal umum | Pesannya sudah menyebut kode outlet, hanya tidak menandai kolom |
| S17 | Pesanan dibatalkan | Juga pesanan menunggu dan kedaluwarsa, serta struk yang dibagikan dari Detail Transaksi |
| S23 | Penyebab: backend | Catatan tersimpan, hanya tidak dikirim di API |
| S28 | Revisi tanpa tombol kembali dan foto lama | Hanya di mock |
| S32 | Tombol kurangi 26dp terkecil | Dengan hitSlop 44dp; yang terkecil Stepper keranjang, 38dp |

Rencana perbaikan untuk Kritis dan Sedang ada di [docs/plan-perbaikan-qa-kritis-sedang.md](docs/plan-perbaikan-qa-kritis-sedang.md).

### Pembaruan `ab69fa6` (PR #29-#34)

Diperiksa lewat kode, bukan di HP. Typecheck lolos dan 1.312 unit test lulus. Isi perubahannya:

| PR | Perubahan |
|---|---|
| #34 | Keranjang dikosongkan setelah Pindai QR dari checkout berhasil |
| #33 | Tambah Produk: Satuan pindah ke bawah Stok awal dan menolak isian tanpa huruf. Koreksi stok mendapat contoh catatan |
| #32 | Hiasan baru di header login |
| #31 | Tab QRIS tetap terpasang saat berganti, tidak dimuat ulang |
| #30 | PNG QRIS memakai desain poster A4 seperti PDF |
| #29 | Banner pembayaran menjadi kartu lime dengan nominal lebih besar |

**Pengaruh ke temuan**

| ID | Status menurut kode | Rincian |
|---|---|---|
| T1 | Sebagian | Keranjang kosong setelah berhasil, bila totalnya sama dengan yang dibayar. Celah tersisa saat status masih menunggu, dan stok serta Riwayat Kasir tetap tidak tercatat |
| R31 | Ditangani | QR yang selesai dibuat kini tampil di tab mana pun |
| R32 | Sebagian | Nominal di Pindai QR tidak lagi hilang saat pindah tab. Nominal dari tab Nominal tetap tidak terbawa |
| S22 | Sebagian (tetap) | Isi PNG berubah, tetapi masih memilih folder, tanpa pesan berhasil, dan nama berkas selalu "qris-statis.png" |
| S14 | Sebagian (tetap) | Dari "Semua outlet", tab Statis tetap memakai outlet utama |
| R27 | Masih ada | Penutup kamera hanya dipasang di panah kembali, bukan di Back Android |
| R22 | Masih ada | Banner tetap tampil 5 detik di atas header, dan kini lebih besar |
| S7 | Masih ada | Petunjuk "Dibuat otomatis jika kosong" tidak berubah |

Temuan lain tidak tersentuh, termasuk K1, K2, T2, T3, T4, T5, dan T6. Tidak ada temuan baru.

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
| Kode | `main` @ `414c7fd`, lalu uji ulang bagian yang berubah pada `f5ec48e`. `ab69fa6` hanya lewat kode |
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

- **Status:** Aplikasi dan backend selesai (28 Des 2026). Outlet terisi di emulator dengan API asli. Notifikasi belum diuji.
- **Langkah:** Buat QR dinamis, batalkan, lalu bayar QR itu lewat simulator. Buka Beranda, Notifikasi, dan Riwayat Transaksi.
- **Aktual:** Pembayaran tercatat "Dalam pemeriksaan", tetapi tidak ada notifikasi dan tidak ada tanda di Beranda. Riwayat menyembunyikannya karena bawaan filter "Berhasil". Bila pemilik memfilter outletnya, hasilnya 0 dari 6 karena outlet di API null. Detailnya hanya menulis "sedang diperiksa". Terulang di 3 skenario: bayar setelah batal, nominal tidak cocok, dan callback ganda.
- **Seharusnya:** Pemilik diberi tahu, melihat outlet dan pesanan asalnya, dan tahu langkah berikutnya.
- **Dampak:** Pembeli sudah membayar, tetapi pemilik tidak tahu. Uang bisa tidak ditagih atau tidak dikembalikan.
- **Penyebab:** Backend: `recordNeedsReview` (payments.service.js) tidak mengirim outletId saat menyimpan, peristiwa `payment.needsReview` tidak punya penerima sehingga notifikasi tidak dibuat, dan alasan serta ID pembayaran asal tersimpan tetapi tidak dikirim di API. Mobile: transactions/index.tsx:27 memakai bawaan SUCCESS dan hanya menerima parameter PENDING; services/home.ts hanya meminta SUCCESS.
- **Catatan kode:** Teks di transactions/[id].tsx:28 dan dynamic-payment.tsx:163 selalu menulis "masuk setelah QR berakhir". Itu keliru untuk nominal tidak cocok dan pembayaran ganda.
- **Saran:** Tampilkan "Perlu ditinjau (n)" di Beranda dan di atas Riwayat, kirim notifikasi, dan isi outlet serta pesanan asal di backend.
- **Bukti:** v-093, v-105, v-106, v-133, v-134

#### K2 · "Total settlement terakhir" lebih kecil dari yang benar-benar cair pada tanggal itu

**BUG** · Mobile · Live + mock · Beranda, tab Settlement

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Buka Beranda > Settlement, lalu bandingkan dengan daftar settlement tanggal yang sama di API.
- **Aktual:** Tertulis Rp26.000 "dari … transaksi di tanggal 24 Des 2026", padahal pada 24 Des cair Rp76.020 (08.00: Rp50.020, 14.00: Rp26.000). Di mock Rp345.000, seharusnya Rp598.000.
- **Seharusnya:** Angka sesuai keterangannya: total satu tanggal, atau tulis "jadwal 14.00".
- **Dampak:** Pemilik mengira uang yang cair kurang dan salah mencocokkan mutasi rekening.
- **Penyebab:** home.tsx:77-90, loadSettlements hanya menjumlah item dengan periodEnd terbaru dari 20 data pertama, sedangkan teksnya memakai tanggal.
- **Saran:** Jumlahkan per tanggal memakai `settlementsForDay` yang sudah ada di services/settlements.ts. Fungsi itu memuat semua halaman, jadi hasilnya tidak terpotong di 20 data.
- **Bukti:** m-036, m-038, v-026

### Tinggi

#### T1 · Pesanan yang sudah dibayar lewat Pindai QR tetap tampil seperti belum dibayar

**UX** · Mobile · Mock (terbukti), live (dialog) · Ringkasan Pesanan, Pindai QR

- **Langkah:** Isi keranjang, Ringkasan Pesanan > Pindai QR > Lanjut pindai > Proses pembayaran > Selesai.
- **Aktual:** Rp36.000 berstatus Berhasil, lalu layar kembali ke pesanan yang sama dengan tombol Buat QR dan Tunai aktif. Stok tetap 50 dan pesanan tidak masuk Riwayat Kasir.
- **Seharusnya:** Pesanan ditandai lunas, stok berkurang, dan keranjang kosong.
- **Dampak:** Pelanggan bisa tertagih dua kali. Stok dan laporan penjualan meleset.
- **Penyebab:** Mobile memakai jalur nominal bebas `/qris/cpm`, bukan checkout pesanan. Komentar "Server belum bisa mengaitkan" di kasir/checkout.tsx:139 sudah usang: `POST /pos/orders/checkout/cpm` ada di `main` backend sejak 23 Des 2026 (POS-19) dan belum dipakai mobile.
- **Status `ab69fa6` (dari kode):** ditangani sebagian. Keranjang dikosongkan saat pembayaran berhasil, dan dialognya sudah menyebutkan hal itu. Yang tersisa:
  - Bila kasir kembali saat status masih menunggu, checkout tetap berisi dengan Buat QR dan Tunai aktif. Pembayaran yang lunas sesudahnya tidak mengosongkan keranjang.
  - Membuka Pindai QR lagi memulihkan percobaan lama tanpa penanda keranjang (cpm-receive.tsx:74), jadi keranjang juga tidak dikosongkan.
  - Stok tidak berkurang dan pesanan tidak tercatat. Karena keranjang kini hilang, daftar barang yang terjual tidak tersimpan di mana pun.
- **Saran:** Pindahkan Pindai QR di checkout ke `/pos/orders/checkout/cpm` mengikuti docs/cpm-checkout-handoff.md. Pesanan, stok, dan Riwayat Kasir langsung tercatat, jadi penanda keranjang tidak lagi diperlukan. Pastikan dulu endpoint-nya sudah aktif di staging.
- **Bukti:** m-119, m-120, m-121

#### T2 · Menyalin dari outlet yang katalognya kosong menghapus katalog tujuan

**BUG** · Mobile + backend · Mock (backend dari kode) · Produk & Stok, Salin katalog

- **Langkah:** Produk & Stok > Salin katalog dari outlet lain > pilih outlet tanpa produk > Ganti katalog tujuan.
- **Aktual:** "0 produk dan 0 kategori baru". Semua produk tujuan menjadi Nonaktif atau hilang, tanpa konfirmasi akhir.
- **Seharusnya:** Outlet kosong tidak bisa dipilih, atau ada peringatan berisi jumlah produk yang akan hilang.
- **Dampak:** Seluruh katalog hilang dalam 3 ketukan dan outlet tidak bisa berjualan. Judul tautannya juga terdengar seperti menambah.
- **Penyebab:** catalog-copy-sheet.tsx memperingatkan bahwa katalog tujuan diganti, tetapi tidak menampilkan jumlah produk sumber dan tidak meminta konfirmasi akhir. Mock tidak menolak sumber kosong. Backend juga tidak: `copyCatalog` (pos.service.js) mereset outlet tujuan sebelum membaca produk sumber.
- **Saran:** Tampilkan "0 produk" di pilihan sumber dan nonaktifkan, minta konfirmasi akhir, dan tolak juga di backend.
- **Bukti:** m-073, m-074, m-075

#### T3 · Push pembayaran tidak pernah datang di APK

**BUG** · Build + backend · APK staging 0.1.11 · Push notification

- **Langkah:** Tutup aplikasi di APK staging, lalu bayar QRIS. Diulang dengan izin notifikasi dinyalakan.
- **Aktual:** Tidak ada notifikasi (2 dari 2). Aplikasi tidak pernah meminta izin notifikasi.
- **Seharusnya:** Notifikasi datang dalam hitungan detik saat aplikasi tertutup.
- **Dampak:** Pemilik tidak tahu ada uang masuk bila aplikasi tidak terbuka.
- **Penyebab:** Dua hal. (1) APK dibuat tanpa google-services, sehingga firebaseConfigured bernilai false dan aplikasi tidak mendaftarkan perangkat. (2) Backend belum punya endpoint `/notifications/devices` maupun pengirim FCM di `main` atau branch remote mana pun.
- **Saran:** Buat endpoint perangkat dan pengirim FCM di backend, sertakan google-services di build EAS, lalu uji dengan APK baru. APK baru saja tidak cukup.
- **Bukti:** Konfigurasi APK, 2 pembayaran

#### T4 · "Cari alamat" selalu gagal

**BUG** · Mobile · Live + mock · Pilih titik lokasi (daftar merchant, Tambah outlet)

- **Langkah:** Pilih di peta, cari "Sarinah Jakarta" atau "Kebon Jeruk".
- **Aktual:** Selalu galat (mock 2 kali, live 1 kali). Kata yang sama berhasil dari PC.
- **Seharusnya:** Hasil alamat tampil.
- **Dampak:** Merchant harus menggeser peta secara manual dari Monas. Ini juga membuat alamat tidak terisi otomatis.
- **Penyebab:** geocoding.ts:49 tidak mengirim User-Agent sendiri. Bawaan okhttp/4.12.0 dijawab 403 oleh Photon (dicoba dari PC), dan nilai yang sama tercatat di riwayat login server.
- **Saran:** Kirim User-Agent aplikasi, atau lewatkan pencarian melalui backend.
- **Bukti:** m-022, m-023, v-015

#### T5 · Transaksi lama praktis tidak bisa dicari

**UX** · Mobile + backend · Live · Riwayat Transaksi

- **Langkah:** Cari satu pembayaran yang lebih lama dari 30 hari.
- **Aktual:** Tidak ada pencarian nominal atau referensi, dan tidak ada tanggal bebas. 590 dari 1.238 pembayaran baru terlihat setelah melewati lebih dari 600 baris, 20 baris per "Muat Lebih Banyak".
- **Seharusnya:** Bisa mencari nominal atau referensi dan memilih tanggal.
- **Dampak:** Komplain pembeli tidak bisa dijawab. Tugas persona pemilik ini gagal sebagian.
- **Penyebab:** Filter hanya memakai RANGE_OPTIONS (transactions/index.tsx:71). API sudah menerima dateFrom/dateTo, jadi tanggal bebas cukup dikerjakan di mobile. Pencarian nominal atau referensi belum ada di API.
- **Saran:** Tambah rentang tanggal bebas dan pencarian nominal/referensi.
- **Bukti:** v-028, apk-riwayat
- **Status (28 Des 2026):** Sebagian di kode (`feat/bantuan-dan-cari-transaksi`). Tanggal bebas dan pencarian nominal jalan tanpa perubahan API; nomor referensi menunggu [backend](docs/bantuan-pengaduan-handoff.md). Belum diuji di HP dengan API live.

#### T6 · Pembayaran yang melewati tengah malam masuk ke hari yang salah

**BUG** · Backend + mobile · Live · Beranda, Riwayat Transaksi

- **Langkah:** Buat QR pukul 23.59, bayar pukul 00.00.
- **Aktual:** "Hari ini" tetap Rp0 dan pembayaran masuk 26 Des. Layar sukses menulis 00.00, daftar menulis 23.59.
- **Seharusnya:** Dihitung pada waktu lunas, dan jamnya sama di semua layar.
- **Dampak:** Omzet harian meleset untuk toko yang buka lewat tengah malam.
- **Penyebab:** Terbukti di kode: analytics.repository.js dan `listPayments` memakai created_at, dan daftar tidak mengirim completedAt. Laporan POS justru memakai completed_at, jadi kedua laporan bisa berbeda. Di mobile, transactions/index.tsx:131, :138, dan :175 mengurutkan, mengelompokkan, dan menulis jam dari createdAt.
- **Saran:** Pakai waktu lunas (WIB) di rekap dan daftar.
- **Bukti:** v-023, v-025, v-030

### Sedang

#### S1 · Pesan galat mentah berbahasa Inggris

**BUG** · Mobile · Live · Semua layar saat offline

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Matikan jaringan, lalu buka Mode Kasir atau Produk & Stok.
- **Aktual:** "fetch failed: java.net.UnknownHostException: Unable to resolve host …", lengkap dengan nama server.
- **Seharusnya:** "Tidak ada koneksi internet. Coba lagi."
- **Dampak:** Pengguna tidak tahu harus berbuat apa.
- **Penyebab:** src/lib/errors.ts:4 meneruskan error.message. Pola yang sama disalin di usePagedList, home.tsx:57, qris.tsx:27, dynamic-payment.tsx:34, static-qr.tsx, dan photo-card.tsx, jadi memperbaiki errors.ts saja tidak cukup.
- **Saran:** Petakan galat jaringan ke satu pesan Indonesia.
- **Bukti:** v-085, v-off-kasir, v-off-pos_products

#### S2 · Tidak ada tanda koneksi putus saat menunggu pembayaran

**UX** · Mobile · Live · QR pesanan (kasir)

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Buka QR pesanan, matikan jaringan.
- **Aktual:** QR dan hitung mundur tetap berjalan seperti normal.
- **Seharusnya:** "Koneksi terputus, status belum diperbarui".
- **Dampak:** Kasir mengira pembeli belum membayar.
- **Penyebab:** Galat polling ditelan di kasir/order/[id].tsx:89. Hal yang sama terjadi di layar QR pemilik (dynamic-payment.tsx:52).
- **Saran:** Tampilkan status koneksi dan tombol Cek pembayaran.
- **Bukti:** v-085

#### S3 · "Semua aman" tampil padahal data stok gagal dimuat

**BUG** · Mobile · Mock · Kasir (POS)

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Buka Kasir (POS) saat permintaan stok gagal.
- **Aktual:** "Perlu perhatian · 0 … Tidak ada stok menipis", sedangkan Produk & Stok menunjukkan 2 produk menipis.
- **Seharusnya:** Tulis bahwa data stok gagal dimuat.
- **Dampak:** Pemilik tidak mengisi ulang stok. Pemicunya di sini ID outlet live yang tersimpan; gangguan jaringan diduga berdampak sama.
- **Penyebab:** pos-home.tsx:56 mengganti galat dengan daftar kosong, dan baris 147-148 tidak memeriksanya. Galat akun kasir (baris 57) dan keadaan masih memuat berakibat sama.
- **Catatan kode:** Tautan "Sebagian data gagal dimuat. Coba lagi" sudah ada di bagian atas (baris 103), tetapi bertentangan dengan "Semua aman" di bawahnya.
- **Saran:** Tampilkan pesan gagal di bagian itu.
- **Bukti:** m-070, m-072

#### S4 · Tetap terblokir setelah QR penghambat dibatalkan

**BUG** · Mobile · Mock · Nonaktifkan outlet

- **Status:** Selesai di `abc3137`, belum diuji di HP.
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
- **Penyebab:** Layar login tetap terpasang di belakang alur reset: forgot-password.tsx:130-134 kembali dengan router.back(), dan isian password di login.tsx:30 tidak dikosongkan.
- **Saran:** Kosongkan kolom saat kembali dari reset.
- **Bukti:** Dump layar

#### S6 · Diskon 150% diterima dan dihitung 100%

**BUG** · Mobile · Live · Ringkasan Pesanan

- **Langkah:** Diskon > Persen > 150.
- **Aktual:** Total Rp0, isian tetap 150, dan Tunai bisa dilanjutkan. Diskon rupiah berlebih ditolak dengan benar.
- **Seharusnya:** Ditolak dengan pesan seperti diskon rupiah.
- **Dampak:** Salah ketik 15 menjadi 150 membuat barang gratis.
- **Penyebab:** Math.min(value, 100) di kasir/checkout.tsx:93; pemeriksaan `tooBig` (:132) hanya untuk diskon rupiah.
- **Saran:** Tolak nilai di atas 100.
- **Bukti:** v-131, v-132

#### S7 · SKU tidak dibuat otomatis

**BUG** · Backend · Live · Produk & Stok

- **Status:** Selesai di backend dan aplikasi (28 Des 2026), belum diuji dengan API asli.
- **Langkah:** Simpan produk dengan SKU kosong.
- **Aktual:** SKU tetap kosong (API: null), padahal form menulis "Dibuat otomatis jika kosong".
- **Seharusnya:** SKU terisi (PRD-02).
- **Dampak:** Pencarian SKU tidak berguna.
- **Penyebab:** Backend tidak membuat SKU (pos.service.js menyimpan apa adanya); petunjuknya di pos/products/form.tsx:315.
- **Saran:** Buat di backend, atau hapus petunjuknya.
- **Bukti:** v-038, v-039

#### S8 · Hitungan stok menipis tidak lengkap (web S4)

**BUG** · Backend · Live · Produk & Stok

- **Langkah:** Bandingkan ringkasan dengan stok di API.
- **Aktual:** Tertulis 5, padahal 6 produk aktif habis. Produk tanpa batas minimum terlewat, produk nonaktif ikut dihitung.
- **Seharusnya:** Semua produk aktif yang habis dihitung.
- **Dampak:** Barang habis tidak ketahuan.
- **Penyebab:** Terbukti di kode: `listLowStock` (pos.repository.js) mensyaratkan min_stock_threshold terisi dan tidak memeriksa status aktif. Salin katalog menonaktifkan produk lama, sehingga selisihnya makin besar.
- **Saran:** Sertakan stok 0 dan abaikan produk nonaktif.
- **Bukti:** v-032

#### S9 · Refund tampil sebagai pengurang, padahal sudah dikeluarkan

**UX** · Mobile + mock · Live · Laporan, Penjualan

- **Langkah:** Laporan > Penjualan > 30 hari.
- **Aktual:** "Kotor … · diskon -… · refund -…" tidak menjumlah ke angka bersih. Angka bersihnya benar.
- **Seharusnya:** Rincian menjumlah ke angka bersih.
- **Dampak:** Pemilik mengira laporannya salah.
- **Penyebab:** sales-summary.tsx:91 dan rinciannya. Di backend, kotor dan bersih hanya menghitung pesanan PAID, jadi refund sudah di luar keduanya. Mock menghitung berbeda (mocks/pos.ts:1044).
- **Catatan kode:** Keterangan "Refund dicatat di tanggal refund" juga salah di live; backend memakai tanggal pesanan selesai.
- **Saran:** Pisahkan: "Refund Rp… (sudah tidak termasuk)".
- **Bukti:** v-052

#### S10 · "Transaksi hari ini" tidak menyebut hanya QRIS

**UX** · Mobile · Mock · Beranda

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Bandingkan Beranda dengan Kasir (POS).
- **Aktual:** Beranda Rp67.000, Kasir (POS) Rp82.000 karena termasuk tunai.
- **Seharusnya:** Label "QRIS hari ini". Perhitungannya sendiri disengaja (BC-40).
- **Dampak:** Omzet disangka lebih kecil.
- **Penyebab:** home.tsx:195.
- **Saran:** Ganti label.
- **Bukti:** m-100, m-101

#### S11 · "Transaksi terakhir" hanya menulis jam

**BUG** · Mobile · Live · Beranda

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Buka Beranda di hari tanpa transaksi.
- **Aktual:** "13:21" ternyata 24 Des, sedangkan ringkasan hari ini Rp0.
- **Seharusnya:** Tampilkan tanggal bila bukan hari ini.
- **Dampak:** Transaksi lama disangka baru masuk.
- **Penyebab:** payment-row.tsx:28 hanya memakai timeWib.
- **Saran:** Tambahkan tanggal.
- **Bukti:** v-001

#### S12 · Peringatan settlement gagal tidak mengantar ke masalahnya

**UX** · Mobile · Mock · Beranda dan Riwayat Settlement

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Beranda > Settlement.
- **Aktual:** "4 settlement gagal" tidak bisa diketuk dan kegagalannya ada di tab Kemarin. Dana yang sama tampil berulang (88, 133, 253, 253 ribu) sehingga terbaca Rp727.000.
- **Seharusnya:** Ketuk langsung ke daftar gagal, dan dana terbawa diberi keterangan.
- **Dampak:** Pemilik panik atau salah hitung.
- **Penyebab:** home.tsx:98 dan :258 menghitung failedRecent tanpa tautan. Layar Settlement selalu mulai dari Hari ini dan tidak menerima parameter hari. Keterangan "ikut jadwal berikutnya" sudah ada di sana, tetapi hanya di tab Hari ini.
- **Saran:** Jadikan tautan dan tulis "dibawa ke jadwal berikutnya".
- **Bukti:** m-036, m-040, m-042

#### S13 · Setelah pukul 20.00 tidak jelas kapan dana cair

**UX** · Mobile · Mock · Beranda dan Riwayat Settlement

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Buka tab Settlement pukul 23.49.
- **Aktual:** Semua jadwal tercentang. "Hari ini" berisi jadwal besok tanpa tanggal, dan settlement hari ini tidak ada.
- **Seharusnya:** "Cair besok, 08.00".
- **Dampak:** Pertanyaan utama pemilik tidak terjawab di layar.
- **Penyebab:** Setelah jadwal terakhir, nextSettlementAt adalah besok 08.00. (1) home.tsx:99-101 mengosongkan nextTime, lalu ScheduleStepper mencentang semua jadwal. (2) settlement-timeline.tsx:32-39 mencocokkan jam saja, sehingga 08.00 hari ini ditandai "Berikutnya" dan jadwal sesudahnya "Belum berjalan". (3) settlements/index.tsx menulis jam tanpa tanggal.
- **Saran:** Tulis tanggal pencairan berikutnya.
- **Bukti:** m-036, m-037, m-038

#### S14 · Pilihan outlet tidak konsisten antarmenu

**UX** · Mobile · Live · Kasir, Produk, Kategori, QRIS

- **Langkah:** Pilih outlet di QRIS atau Mode Kasir, lalu buka Produk atau Kategori.
- **Aktual:** Kembali ke outlet utama. Dari "Semua outlet", QRIS diam-diam memakai outlet utama.
- **Seharusnya:** Outlet terakhir dipakai di semua menu, atau pengguna diminta memilih.
- **Dampak:** Produk atau uang masuk ke outlet yang salah.
- **Penyebab:** outlet-store menyimpan dua pilihan: selectedOutletId (Beranda, Produk, laporan) dan checkoutOutletId (Mode Kasir). Pilihan di layar QRIS hanya disimpan lokal (qris.tsx:38). Bila kosong, qris.tsx:41 dan use-stock-outlet.ts memakai outlet utama tanpa memberi tahu.
- **Saran:** Satukan sumber pilihan outlet.
- **Bukti:** v-017, v-031, link-pos_categories

#### S15 · Kode outlet terisi dari sesi lain, pesannya tidak menunjuk kolom

**UX** · Mobile · Live · Login kasir

- **Langkah:** Login kasir outlet lain di HP yang sama.
- **Aktual:** Kolom berisi zk83-01. Pesan gagalnya sudah menyebut "Kode outlet, username, atau password salah.", tetapi tidak menandai kolom mana pun. Dialog akun kasir baru tidak menyebut kode outlet (CSH-01).
- **Seharusnya:** Kode outlet tampil di dialog akun baru, dan pesan menyebut kode outlet.
- **Dampak:** Kasir baru gagal masuk di hari pertama.
- **Penyebab:** login.tsx:27 mengambil nilai dari device-store; login.tsx:96 hanya menampilkan dialog; password-reveal.tsx hanya menampilkan username dan password.
- **Saran:** Tampilkan kode outlet di dialog akun baru, beserta tombol Bagikan. Server sengaja tidak membedakan mana yang salah, jadi cukup tekankan kode outlet di pesan dan beri tanda bahwa kolomnya terisi otomatis.
- **Bukti:** v-058

#### S16 · Jam terpotong dan tidak ada total tunai

**UX** · Mobile · Live · Riwayat kasir

- **Langkah:** Buka Riwayat dari Mode Kasir.
- **Aktual:** "27 Des 2026 · ...". Ringkasan hanya merinci QRIS.
- **Seharusnya:** Jam terlihat, tunai dan QRIS dirinci.
- **Dampak:** Struk sulit dicari dan laci sulit dicocokkan.
- **Penyebab:** order-row.tsx:33-34 menulis satu baris dengan nama outlet lebih dulu, jadi jamnya terpotong. services/kasir-summary.ts hanya menjumlah QRIS milik kasir.
- **Saran:** Tampilkan jam lebih dulu, dan tambah total tunai.
- **Bukti:** v-074, v-082

#### S17 · Tampil seperti bukti bayar

**UX** · Mobile · Live · Pesanan dibatalkan

- **Langkah:** Batalkan pesanan QRIS.
- **Aktual:** Struk lengkap dengan barcode dan "Terima kasih sudah berbelanja".
- **Seharusnya:** Tanda DIBATALKAN yang jelas, tanpa ucapan terima kasih.
- **Dampak:** Bisa disalahgunakan sebagai bukti bayar.
- **Penyebab:** kasir/order/[id].tsx menampilkan komponen Receipt untuk semua status, termasuk yang menunggu dan kedaluwarsa. Penandanya hanya teks status dan pemberitahuan stok dilepas.
- **Catatan kode:** Bagikan di Detail Transaksi (transactions/[id].tsx:84) juga mengirim struk berakhiran "Terima kasih!" tanpa tanda batal, apa pun statusnya.
- **Saran:** Ganti dengan ringkasan pembatalan.
- **Bukti:** v-087

#### S18 · Alamat tidak terisi dari peta dan pesannya tersembunyi

**BUG** · Mobile · Mock · Alamat usaha (daftar merchant)

- **Langkah:** Pilih titik > Pakai titik ini.
- **Aktual:** Alamat kosong. Keterangannya ada di bawah layar, tertutup tombol Lanjut.
- **Seharusnya:** Alamat terisi, atau pesan tampil di dekat kolom.
- **Dampak:** Pengguna mengira tombolnya rusak.
- **Penyebab:** address.tsx:104 menelan galat reverseGeocode; pesannya di baris 203, di bawah kolom titik lokasi. Fungsi `lookup` di geocoding.ts sama dengan yang dipakai pencarian alamat, jadi akarnya sama dengan T4.
- **Saran:** Pindahkan pesan ke bawah kolom alamat.
- **Bukti:** m-026

#### S19 · Alamat dan titik peta boleh tidak cocok

**UX** · Mobile · Mock · Alamat usaha, Ringkasan

- **Langkah:** Isi alamat Tebet, pilih titik di Monas, lalu kirim.
- **Aktual:** Diterima. Titiknya tidak tampil di ringkasan.
- **Seharusnya:** Peringatan, dan titik terlihat di ringkasan.
- **Dampak:** Pengajuan bisa ditolak karena lokasi salah.
- **Penyebab:** address.tsx hanya memeriksa format koordinat. Ringkasan live (review.tsx, LiveReview) menampilkan alamat tanpa titik lokasi.
- **Saran:** Tampilkan peta kecil di ringkasan.
- **Bukti:** m-026, m-030

#### S20 · Form kosong hanya menandai satu kolom

**BUG** · Mobile · Live · Tambah outlet

- **Langkah:** Kirim form kosong.
- **Aktual:** Hanya "Rekening pencairan" yang ditandai.
- **Seharusnya:** Semua kolom wajib ditandai sekaligus.
- **Dampak:** Pengguna memperbaiki satu per satu.
- **Penyebab:** outlets/form.tsx:148-165, submit() berhenti di galat pertama, dan `error` hanya bisa menampung satu kolom (nama atau rekening).
- **Saran:** Kumpulkan semua galat.
- **Bukti:** v-006

#### S21 · Kota hanya 5 pilihan

**UX** · Backend / data · Live · Tambah outlet

- **Langkah:** Buka pilihan kota.
- **Aktual:** Jakarta, Bandung, Denpasar, Medan, Surabaya.
- **Seharusnya:** Semua kota/kabupaten, dengan pencarian.
- **Dampak:** Merchant kota lain tidak bisa menambah outlet dengan data benar.
- **Penyebab:** Master kota di backend hanya diisi 5 baris (migrasi seed_reference). Pilihan kota di mobile juga belum punya pencarian, jadi keduanya perlu dikerjakan.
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
- **Status `ab69fa6` (dari kode):** desain PNG menjadi poster A4. Sisa masalahnya sama. Hasil gambar dan keterbacaan QR yang baru belum diuji; u-png-* adalah desain lama.
- **Saran:** Simpan langsung ke Galeri, tampilkan pesan berhasil, dan pakai nama outlet di nama berkas.
- **Bukti:** v-144, v-145

#### S23 · Catatan hilang setelah pembayaran selesai (web R24)

**BUG** · Backend · Live · Detail transaksi

- **Status:** Selesai di backend dan aplikasi (28 Des 2026), belum diuji dengan API asli.
- **Langkah:** Buat QR dengan catatan, lalu bayar.
- **Aktual:** "QA Mobile 1" tidak tampil lagi.
- **Seharusnya:** Catatan tetap ada.
- **Dampak:** Pembayaran sulit dikenali.
- **Penyebab:** Catatan tersimpan di database (payments.notes), tetapi `toPayment` di payments.mapper.js tidak mengirimkannya. Tipe PaymentDetail di mobile juga belum punya kolomnya.
- **Saran:** Simpan dan kirim catatan di detail.
- **Bukti:** v-022, v-030

#### S24 · Data teknis tampil atau konteks hilang (stok: web R8)

**BUG** · Backend + mobile · Live · Detail Produk, Detail Kasir, Notifikasi

- **Status:** Sebagian (28 Des 2026). Riwayat stok dan notifikasi selesai di kode; nama perangkat di riwayat login belum.
- **Langkah:** Buka riwayat stok, riwayat login kasir, dan notifikasi.
- **Aktual:** Riwayat stok menulis UUID, riwayat login menulis "okhttp/4.12.0" dan IP, notifikasi tidak menyebut outlet (NOTIF-03).
- **Seharusnya:** Nama orang, nama perangkat, dan nama outlet.
- **Dampak:** Perubahan stok dan login mencurigakan tidak bisa dikenali.
- **Penyebab:** Backend mengirim stock_history.actor mentah (ID pengguna) dan teks notifikasi pembayaran tanpa outlet. Untuk perangkat, backend sudah menyimpan User-Agent; http.ts di mobile yang tidak mengisinya.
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
- **Penyebab:** pos/products/form.tsx:96 memakai kategori pertama bila belum dipilih.
- **Saran:** Mulai dari "Pilih kategori".
- **Bukti:** v-033

#### S27 · Informasi penting tidak ditandai

**UX** · Mobile · Live · Stok outlet, Detail outlet

- **Langkah:** Buka Stok di Mode Kasir dan Detail outlet.
- **Aktual:** Stok 0 tampil sama dengan stok aman. Peta outlet hanya gambar hiasan, tetapi ditulis "Tersimpan di peta".
- **Seharusnya:** "Habis" diberi tanda, dan titik asli bisa dilihat.
- **Dampak:** Barang habis dan lokasi salah terlewat.
- **Penyebab:** cashier-stock.tsx tab Produk hanya menulis "Stok 0" (tab Stok menipis sudah menulis "Habis"). outlets/[id].tsx:87-89 memakai MapMiniIllustration, gambar hiasan.
- **Saran:** Beri label Habis dan tampilkan peta asli.
- **Bukti:** v-075, v-110

#### S28 · Keterangan kurang jelas di saat penting

**UX** · Mobile · Live + mock · Detail transaksi, Ringkasan pengajuan, Revisi

- **Status:** Sebagian. Kode bantuan sudah jelas (`abc3137`) dan tarif MDR sudah tampil. Tautan S&K menunggu URL naskah resmi.
- **Langkah:** Buka ketiga layar.
- **Aktual:** "Sebutkan kode ini" tidak menunjuk kode yang mana. S&K bukan tautan dan tarif MDR tidak disebut. Di mock, Revisi tidak punya tombol kembali atau foto lama; versi live sudah punya keduanya.
- **Seharusnya:** Satu kode ditonjolkan, S&K bisa dibuka, MDR ditulis.
- **Dampak:** Pengguna menyetujui tanpa tahu biayanya.
- **Penyebab:** transactions/[id].tsx:167; review.tsx:198 dan :300 (T-19 di audit lama); revision.tsx hanya di MockRevision. API `GET /reference/mdr-tariffs` sudah tersedia.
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

- **Status:** Selesai di `abc3137`, belum diuji di HP.
- **Langkah:** Ukuran font HP 2.0, buka Settlement.
- **Aktual:** "Rp18.50" lalu "0" di baris berikutnya. Mulai 1.3, "menunggu" juga terpotong.
- **Seharusnya:** Nominal tidak pernah terbelah.
- **Dampak:** Rp18.500 terbaca Rp1.850.
- **Penyebab:** Gaya `big` 22sp dalam kartu setengah lebar di settlements/index.tsx tidak memakai numberOfLines atau adjustsFontSizeToFit. Beranda sudah memakainya.
- **Saran:** Kecilkan otomatis (adjustsFontSizeToFit).
- **Bukti:** f20-settlements, f13-settlements, d360-settlements

#### S31 · Kontras teks terlalu rendah, dan memburuk

**UI** · Mobile · Hitungan tema · Semua tautan oranye

- **Langkah:** Hitung dari src/theme/index.ts.
- **Aktual:** #FF8500 di putih 2,44:1. Audit lama mencatat tautan #B4500A 5,13:1 (lulus). Tab kategori kasir 2,88:1, placeholder 2,65:1.
- **Seharusnya:** Minimal 4,5:1.
- **Dampak:** Aksi penting (Batalkan QR, Lupa password, Ganti) sulit dibaca di luar ruangan.
- **Penyebab:** src/theme/index.ts: `link` (:20), `army` (:11), `placeholder` (:32). Rasio dihitung ulang dan cocok (X-1, T-21 di audit lama).
- **Saran:** Pakai lagi oranye tua untuk teks.
- **Bukti:** Hitungan, v-136

#### S32 · Banyak area sentuh di bawah 48dp

**UI** · Mobile · Live · Umum, Mode Kasir

- **Langkah:** Baca ukuran dari dump layar.
- **Aktual:** Tombol kurangi 26dp (bila meleset, barang bertambah), pemilih outlet 36dp, tab 38dp, filter 40dp, tombol kepala layar 44dp.
- **Seharusnya:** Minimal 48dp.
- **Dampak:** Salah ketuk saat melayani cepat.
- **Penyebab:** Area sentuh dengan hitSlop: tombol kurangi di katalog 26dp menjadi 44dp (kasir/index.tsx:232), tetapi Stepper di keranjang 30dp hanya menjadi 38dp (ui/molecules/list.tsx:156). Itu yang terkecil. Lainnya di segmented.tsx dan filter-dropdown.tsx (X-2, T-22 di audit lama).
- **Saran:** Perbesar Stepper keranjang dan tombol kurangi lebih dulu.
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
| R31 | BUG | QRIS, tab Nominal | Pindah tab sesaat setelah "Buat QR": QR tetap dibuat tanpa ditampilkan, lalu tab Nominal kembali Rp0 tanpa pesan. QR masih bisa dibuka dari Beranda (live, 1 kali). Tab tidak dikunci saat memproses (`qris.tsx:54` di `f5ec48e`). **Ditangani di `ab69fa6`, belum diuji di HP** | u-046, u-047, u-048 |
| R32 | UX | QRIS, tab Pindai QR | Nominal dari tab Nominal tidak terbawa, dan nominal di Pindai QR hilang saat pindah tab. **Bagian kedua ditangani di `ab69fa6`, belum diuji di HP** | Dump layar |
| R33 | UI | Login | Baris "Belum punya akun? Daftar jadi merchant" terpotong di kedua sisi pada font 2.0 (emulator, 360dp) | Emulator, tanpa screenshot |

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
| Push di APK | APK tanpa Firebase, dan backend belum punya pengirim push (T3) |
| Suara dan pembacaan nominal | Tidak bisa didengar lewat adb |
| TalkBack | Hanya label dari dump layar yang diperiksa |
| Paket di live dan APK | Dimatikan di `.env`. Di APK, opsinya tidak terlihat walau profil staging menyalakannya (web T3). Alur diuji di mock |
| Salin katalog, nonaktif POS/outlet, ganti password pemilik, kirim pengajuan di live | Dilarang untuk data live |
| OTP email di live | Tidak ada akses ke kotak masuk |
| iOS dan tablet | Tidak ada perangkat |
| Sebagian form baru di `f5ec48e` | Reset password, persetujuan, revisi, KTP, OTP outlet, dan pindah outlet kasir hanya diperiksa lewat kode |
| Semua perubahan `ab69fa6` | HP tidak tersambung saat pemeriksaan |
| Semua perbaikan `abc3137` dengan API live | Hanya diuji dengan data mock; butuh APK staging baru dan akun staging |

**Daftar cek manual**

- [ ] `abc3137`: bayar QR yang sudah dibatalkan, bayar dengan nominal berbeda, dan bayar dua kali. Ketiganya harus tampil di "Perlu ditinjau", juga saat satu outlet dipilih (K1).
- [ ] `abc3137`: cocokkan "Total settlement terakhir" dengan API, siang hari dan setelah pukul 20.00 (K2, S13).
- [ ] `abc3137`: mode pesawat saat QR pesanan dan QR pemilik terbuka, lalu nyalakan lagi (S2). Buka Kasir (POS) saat offline (S3).
- [ ] `abc3137`: Nonaktifkan outlet > lihat QR menunggu > batalkan > kembali (S4).
- [ ] `ab69fa6`: bayar lewat Pindai QR dari checkout sebagai kasir dan pemilik. Keranjang harus kosong. Ulangi dengan kembali saat status masih menunggu (T1).
- [ ] `ab69fa6`: ketuk Buat QR lalu langsung pindah tab. QR harus tetap tampil (R31).
- [ ] `ab69fa6`: unduh PNG QRIS yang baru, periksa tampilannya, lalu pindai (S22).
- [ ] `ab69fa6`: lihat header login, banner lime, dan form produk dengan font 1.3.
- [ ] Pindai QR CPM dari HP lain: berhasil, ditolak, dan QR bukan QRIS. Perhatikan juga letak tombol "Proses pembayaran" di bawah kamera.
- [ ] Nyalakan Suara, bayar QRIS, dengarkan nominalnya.
- [ ] Dengan TalkBack: Beranda, satu transaksi tunai, dan layar QR.
- [ ] Setelah pengirim push di backend siap: pasang APK baru yang memuat Firebase, tutup aplikasi, lalu bayar.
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
