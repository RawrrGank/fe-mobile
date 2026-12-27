# Rencana perbaikan temuan QA: Kritis dan Sedang

Mencakup K1-K2 dan S1-S32 dari [QA_FINDINGS_MOBILE.md](../QA_FINDINGS_MOBILE.md), dicocokkan dengan kode mobile `ab69fa6` dan backend `ac5c37f`.

## Status (27 Desember 2026)

| PR | Status |
|---|---|
| **PR 1**, uang dan koneksi | **Selesai di kode**, masuk `main` lewat #37 (`abc3137`). OTA `preview` sudah terbit. Belum diuji di HP dengan API live |
| **PR backend** | Belum dimulai. K1 belum tuntas tanpa ini |
| **PR 2**, Kasir, form, dan tampilan | **Selesai di kode** di `fix/qa-kasir-form-tampilan`, termasuk T2 sisi mobile. Belum diuji di HP dengan API live |
| **PR 3**, outlet, alamat, dan lainnya | Belum dimulai. Menunggu keputusan 1 (S14) |

Hasil per temuan ada di [QA_FINDINGS_MOBILE.md](../QA_FINDINGS_MOBILE.md), bagian Status perbaikan.

**Yang berbeda dari rencana di PR 1**

- S1: pesannya "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.", karena server yang mati juga menghasilkan galat yang sama.
- S4: yang ditambahkan ke grup `sales` hanya `["outlets", "form"]`, supaya data outlet lain tidak ikut dimuat ulang.
- K1: aplikasi belum membaca `reviewReason` dan `relatedPaymentId`, karena API belum mengirimnya. Tambahkan setelah B1.
- S30: Jadwal settlement juga dibetulkan, karena nominalnya keluar dari tepi layar di font 2.0.

**Yang berbeda dari rencana di PR 2**

- Tambahan: T2 sisi mobile dan R33 (baris daftar di Login terpotong pada font 2.0).
- S9: `mocks/pos.ts` tidak diubah. Mock mengikuti PRD POS-08 (refund mengurangi angka bersih), sedangkan backend mengeluarkan pesanan refund dari angka kotor. Laporan membaca angka yang diterima dan menulis rinciannya sesuai itu, jadi selalu menjumlah. **Perbedaan backend dengan PRD perlu diputuskan PM dan backend.**
- S15: peringatan sebelum berbagi tampil di dalam sheet yang sama, bukan dialog terpisah.
- S16: selain tunai, QRIS juga dirinci untuk semua pesanan. Baris QRIS milik kasir sendiri dihapus karena tidak menjumlah ke total.
- S17: struk refund yang dicetak ulang juga diberi tanda DIREFUND.

## Ringkasan

- **3 PR mobile**, semuanya bisa dikirim lewat OTA. Yang butuh APK baru hanya simpan langsung ke Galeri (S22), dan itu dipisah.
- **1 PR backend** di `be-api-express`. S8 dan S21 baru selesai setelah backend berubah. K1, S23, dan S24 butuh kedua sisi.
- **PR 1** memuat K1 dan K2, dan sudah selesai di kode.
- M1-M9 dan B1-B3 adalah paket kerja di dalam PR tersebut, bukan PR terpisah.

Ukuran: **S** satu atau dua berkas, **M** beberapa berkas dalam satu area, **L** lintas layar atau lintas repo.

### Di luar rencana ini

T1-T6 (Tinggi) tidak termasuk. Tiga di antaranya terkait:

- **T4** adalah akar S18. Tanpa User-Agent, alamat tetap tidak terisi dari peta. Perbaikannya kecil (`geocoding.ts:49`) dan sebaiknya ikut di M8.
- **T1** kini bisa diperbaiki di mobile karena endpoint-nya sudah ada. Risikonya tagihan ganda, jadi sebaiknya segera dikerjakan.
- **T3** butuh pengirim push di backend dan APK baru. Sampai itu selesai, pemberitahuan K1 hanya terlihat di dalam aplikasi.

## Keputusan yang dibutuhkan

| # | Temuan | Pertanyaan | Usulan | Pemutus |
|---|---|---|---|---|
| 1 | S14 | Outlet mana yang dipakai saat pilihan "Semua outlet"? | Outlet operasional terakhir. Bila belum ada dan outlet lebih dari satu, minta pengguna memilih | PM |
| 2 | S28 | Di mana naskah Syarat & Ketentuan? | Perlu URL resmi. Tarif MDR bisa tampil lebih dulu | PM / legal |
| 3 | S7 | SKU dibuat otomatis atau petunjuknya dihapus? | Hapus petunjuk sekarang, buat di backend sesuai PRD-02, lalu tampilkan lagi | PM + backend |
| 4 | S21 | Sumber daftar kota/kabupaten dan label QRIS-nya? | Data resmi wilayah, label maksimal 15 karakter | Backend |

PR 2 bisa berjalan tanpa menunggu. PR 3 menunggu keputusan 1.

## Pembagian PR

| Urutan | PR | Paket | Temuan | Bergantung pada |
|---|---|---|---|---|
| 1 (selesai) | **PR 1** `fix/qa-uang-dan-koneksi` | M1, M2, M3 | K1, K2, S1-S4, S10-S13, S28 (kode referensi), S30 | - |
| 2 | **PR backend** | B1, B2, B3 | K1, S7, S8, S21, S23, S24 | PR 1 sudah terpasang, untuk tipe notifikasi baru |
| 3 (selesai di kode) | **PR 2** `fix/qa-kasir-form-tampilan` | M4, M5, M7 | S5, S6, S7 (petunjuk), S9, S15-S17, S20, S25-S27 (label Habis), S31, S32, T2 (mobile), R33 | PR 1 |
| 4 | **PR 3** `fix/qa-outlet-alamat-lainnya` | M6, M8, M9 | S14, S18, S19, S21 (pencarian), S22 (tanpa Galeri), S23, S24 (nama perangkat), S27 (peta), S28 (S&K, MDR), S29 | Keputusan 1. T4 untuk S18, PR backend untuk S23 |

- Satu commit per paket atau temuan, supaya review mudah dan satu bagian bisa dibatalkan sendiri.
- Bila keputusan 3 dan 4 belum ada, B3 (SKU dan kota) disusulkan supaya PR backend tidak tertahan.
- Paket M3 mengubah helper galat yang dipakai banyak layar, jadi PR 1 digabung lebih dulu.

---

## Kritis

### K1 · Pembayaran yang perlu ditinjau tidak terlihat

**Mobile (M2)**

1. `services/payments.ts`: tambah `total` di `meta` (API sudah mengirimnya), serta `reviewReason?` dan `relatedPaymentId?` di `PaymentDetail`.
2. Beranda: baris "Perlu ditinjau (n)" yang membuka `/transactions?status=NEEDS_REVIEW`. Muat dengan query terpisah supaya kegagalannya tidak menggagalkan Beranda.
3. `transactions/index.tsx`: terima parameter `NEEDS_REVIEW`, dan sematkan bagian "Perlu ditinjau" di atas daftar dengan pola `PendingSection`.
4. **Untuk hitungan dan daftar ini, jangan kirim filter outlet** sampai B1 terpasang. Outlet di data lama kosong, jadi filter per outlet menghasilkan 0. Tulis "Outlet belum diketahui" untuk baris tanpa outlet.
5. `transactions/[id].tsx:28` dan `dynamic-payment.tsx:163`: ganti dengan teks yang benar untuk semua sebab, lalu tulis langkah berikutnya. Usulan: "Uang masuk, tetapi tidak cocok dengan tagihan. Jangan serahkan barang dua kali. Hubungi bantuan dengan nomor referensi di bawah." Bila `reviewReason` ada, sebutkan sebabnya.
6. `services/notifications.ts` dan `notifications.tsx`: tambah tipe `PAYMENT_NEEDS_REVIEW` beserta tujuannya, dan masukkan ke `NEEDS_ACTION`. **Ubah juga tujuan untuk tipe yang tidak dikenal**, yang sekarang membuka status pendaftaran.
7. Mock: tambah satu data tanpa outlet supaya kasus live bisa diulang.

**Backend (B1)**

1. `recordNeedsReview`: terima dan simpan `outletId` dari pembayaran asal. Ada dua pemanggil: `webhook.service.js:140` dan job kedaluwarsa di `payments.service.js:640`.
2. Migrasi: isi `outlet_id` data lama dari pembayaran asal.
3. `toPayment` dan `toPaymentListItem`: kirim `relatedPaymentId` dan `reviewReason` berupa kode (`LATE`, `AMOUNT_MISMATCH`, `DOUBLE_PAYMENT`). Jangan mengisi `orderId`, supaya tidak dianggap pembayaran pesanan.
4. Pasang penerima `payment.needsReview` yang membuat notifikasi berisi nominal, outlet, dan tautan `/payments/{id}`.
5. Perbarui `openapi.yaml` dan salinan Apidog di mobile.

**Selesai bila**

- Bayar setelah batal, nominal tidak cocok, dan pembayaran ganda masing-masing muncul di Beranda, Riwayat, dan Notifikasi.
- Tetap terlihat saat satu outlet dipilih.
- Tidak menambah "Transaksi hari ini" (BC-40), dan bawaan filter Riwayat tetap "Berhasil" (QR-10).

**Tes:** `screens-home`, `services-notifications`, `services-payments-settlements`, dan tes baru untuk Riwayat. Di backend, tes integrasi untuk ketiga skenario.

### K2 · Total settlement terakhir terlalu kecil

**Mobile (M1)**, `home.tsx:77-90`

1. Ambil settlement berhasil terbaru (`size: 1`), lalu tentukan tanggal WIB dari `createdAt`.
2. Panggil `settlementsForDay(outletId, tanggal, today)`, saring yang `SUCCESS`, lalu jumlahkan nominal dan jumlah transaksinya.
3. Teksnya tidak perlu diubah, karena angkanya kini memang total satu tanggal.

`settlementsForDay` memuat semua halaman dan menyaring dengan tanggal yang sama dengan teksnya (`created_at`), jadi keduanya tidak bisa berbeda.

**Selesai bila** dua jadwal di hari yang sama (Rp50.020 dan Rp26.000) tampil Rp76.020, angka Beranda sama dengan "Cair kemarin" atau "Sudah cair hari ini" untuk outlet yang sama, dan settlement gagal tidak ikut dijumlah.

**Tes:** `screens-home` dengan dua jadwal sehari, lebih dari 20 settlement sehari, dan satu yang gagal.

---

## Sedang

### M1 · Beranda dan Settlement

| ID | Perubahan | Selesai bila |
|---|---|---|
| S10 | `home.tsx:195` dan teks galatnya: "QRIS hari ini" | Label tidak lagi tertukar dengan penjualan POS |
| S11 | `payment-row.tsx:28`: tambah tanggal bila bukan hari ini (WIB) | Transaksi 24 Des tertulis "24 Des · 13.21" |
| S12 | Pemberitahuan gagal bisa diketuk. `settlements/index.tsx` menerima parameter hari; tujuan dipilih dari tanggal gagal terbaru. Keterangan "dibawa ke jadwal berikutnya" tampil di semua hari | Dua ketukan sampai ke detail yang gagal. Untuk gagal yang lebih lama dari kemarin, buka detailnya langsung |
| S13 | `settlement-timeline.tsx:32`: tandai "Berikutnya" hanya bila tanggalnya hari ini. Beranda dan ringkasan Settlement menulis "Cair besok, 08.00 WIB" | Pukul 23.49, jadwal hari ini tetap menunjukkan hasilnya dan pencairan berikutnya menyebut besok |
| S30 | `settlements/index.tsx`, gaya `big`: `numberOfLines={1}` dan `adjustsFontSizeToFit` | Font 2.0 di 360dp: Rp18.500 tetap satu baris |

**Tes:** `screens-home` dan `screens-settlements-list` dengan jam tiruan 12.30, 20.01, dan 23.49 WIB.

### M2 · Detail transaksi

| ID | Perubahan | Selesai bila |
|---|---|---|
| S28a | `transactions/[id].tsx:167`: tonjolkan satu kode, nomor referensi bila ada, atau ID transaksi. Kode lain di bawah "Kode lainnya" | Kalimat bantuan menyebut nama kodenya |

### M3 · Galat dan koneksi

| ID | Perubahan | Selesai bila |
|---|---|---|
| S1 | `services/http.ts`: bungkus kegagalan `fetch` menjadi satu galat jaringan berpesan "Tidak ada koneksi internet. Coba lagi." Biarkan `AbortError` apa adanya. Ganti salinan `errorMessage` dengan `lib/errors.ts` di `use-paged-list.ts`, `home.tsx:57`, `qris.tsx:27`, `dynamic-payment.tsx:34`, `static-qr.tsx`, dan `photo-card.tsx` | Tidak ada nama server atau teks Inggris saat offline |
| S2 | `kasir/order/[id].tsx:82-100` dan `dynamic-payment.tsx:53`: setelah 2 kegagalan beruntun, tampilkan "Koneksi terputus, status belum diperbarui" dan tombol cek. Hilang saat polling berhasil. Query memakai `networkMode: "offlineFirst"`, jadi polling tetap menghasilkan galat saat offline | Muncul dalam sekitar 5 detik dan hilang sendiri |
| S3 | `pos-home.tsx`: bedakan memuat, gagal, dan kosong untuk stok dan kasir. "Semua aman" hanya tampil bila keduanya berhasil dimuat | Galat stok menampilkan pesan gagal, bukan "0" |
| S4 | `lib/query-client.ts`: tambah `["outlets"]` ke grup `sales`. `outlets/form.tsx` memuat ulang saat kembali fokus | Membatalkan QR lalu kembali langsung mengaktifkan tombol, dan isian form tidak hilang |

**Risiko S1:** alur CPM membedakan `ApiError` dari galat lain untuk memutuskan apakah pembayaran belum pasti. Galat jaringan **tidak boleh** menjadi `ApiError`, dan harus ada tes yang menjaganya.

**Tes:** `lib-errors`, `services-http`, `lib-extra-query-client`, `screens-order-detail`, `components-dynamic-payment`, `screens-cpm-cart`.

### M4 · Mode Kasir

| ID | Perubahan | Selesai bila |
|---|---|---|
| S6 | `checkout.tsx:93` dan `:132`: `tooBig` juga berlaku untuk persen di atas 100, dengan pesan galat | 150% mematikan semua tombol bayar; 100% tetap bisa |
| S16 | `order-row.tsx:33`: jam lebih dulu, nama outlet terakhir. `kasir-summary.ts`: jumlahkan tunai di perulangan yang sama, tampilkan di `history.tsx` | Jam terbaca di 360dp dengan font 1.3. Tunai + QRIS sama dengan total |
| S17 | `receipt.tsx`: struk lengkap hanya untuk `PAID` dan `REFUNDED`. Status lain memakai ringkasan tanpa barcode dan ucapan terima kasih, dengan tanda status besar. `receiptText` menulis DIBATALKAN, KEDALUWARSA, atau BELUM DIBAYAR; sembunyikan Bagikan struk di `transactions/[id].tsx` untuk yang belum lunas | Tidak ada jalan membagikan struk yang tampak lunas dari pesanan batal |
| S27a | `cashier-stock.tsx`: pakai `StockBadge` di tab Produk dan detailnya | Stok 0 bertanda "Habis" |
| S32 | Lihat di bawah | Tombol kurangi dan tambah minimal 48dp |

**S32, bertahap.** Hitung area sentuh dengan hitSlop, bukan ukuran gambarnya.

1. Stepper keranjang (`ui/molecules/list.tsx:153`): 38dp menjadi 48dp.
2. Tombol kurangi di katalog (`kasir/index.tsx:232`): 44dp menjadi 48dp, dan beri jarak dari area yang menambah barang.
3. `segmented.tsx` (38dp), `filter-dropdown.tsx` (40dp), dan `iconBtn` (44dp): naikkan ke 48dp di komponen bersama, lalu periksa tata letak di 360dp dengan font 1.3.

**Tes:** `cart-store`, `store-cart-extra`, `screens-order-detail`, tes `receiptText` per status, dan `kasir-summary`.

### M5 · Form dan login

| ID | Perubahan | Selesai bila |
|---|---|---|
| S5 | `login.tsx`: kosongkan password saat layar kehilangan fokus; email tetap | Password baru tidak tersambung ke yang lama |
| S7a | `form.tsx:315`: hapus "Dibuat otomatis jika kosong" sampai B3 terpasang | Form tidak menjanjikan yang tidak terjadi |
| S15 | `password-reveal.tsx`: tambah kode outlet dan tombol Bagikan (`Share.share`), dipakai saat akun dibuat dan password direset. `login.tsx`: tulis "Terisi dari login terakhir" di kolom kode outlet, dan pesan gagal menyarankan memeriksa kode outlet lebih dulu | Kasir baru menerima tiga data masuk dalam satu pesan |
| S20 | `outlets/form.tsx:148`: kumpulkan galat per kolom (`Record<string, string>`), termasuk galat server lewat `fieldErrors` | Form kosong menandai semua kolom wajib sekaligus |
| S25 | `form.tsx:297`: `autoCorrect={false}` di nama produk, juga nama kategori dan outlet | "QA Teh Mobile" tersimpan sama |
| S26 | `form.tsx:96`: hapus kategori bawaan dan wajibkan memilih | Kategori kosong saat dibuka, dan Simpan memberi pesan |

**S15:** pesan yang dibagikan memuat password awal. Tampilkan peringatan sebelum membuka menu Bagikan. Kasir tetap wajib menggantinya saat login pertama.

**Tes:** `screens-form-errors`, `screens-product-form-draft`, `password-reveal`, dan tes login setelah reset.

### M6 · Pilihan outlet (S14)

Pertahankan dua nilai di `outlet-store`, tetapi beri aturan yang jelas:

- `selectedOutletId` adalah **filter** untuk Beranda, Riwayat, laporan, dan Settlement. Nilainya boleh "Semua outlet".
- `checkoutOutletId` adalah **outlet operasional** untuk Kasir, QRIS, Produk, Stok, dan Kategori. Nilainya selalu satu outlet.
- Memilih satu outlet di filter ikut mengubah outlet operasional. Memilih "Semua outlet" tidak mengubahnya.
- Bila outlet operasional kosong dan outlet aktif lebih dari satu, layar meminta memilih. Tidak ada lagi pengganti diam-diam ke outlet utama.

Berkas: `outlet-store.ts`, `use-stock-outlet.ts`, `use-outlet-filter.ts`, `qris.tsx`, `cpm-receive.tsx`, `kasir-outlet.tsx`, dan `home.tsx:116`.

**Risiko:** mengganti outlet kasir mengosongkan keranjang. Bila filter diganti saat keranjang berisi, jangan ubah outlet operasional tanpa konfirmasi.

**Selesai bila** outlet yang dipilih di QRIS tetap dipakai di Mode Kasir, Produk, dan Kategori, juga setelah aplikasi dibuka ulang, dan kosong lagi setelah logout.

**Tes:** `store-pos-outlet`, `hooks-outlets`, `screens-qris-tabs`, `store-logout-reset`. Perbarui bagian outlet di `docs/project-context.md`.

### M7 · Kontras dan laporan

| ID | Perubahan | Selesai bila |
|---|---|---|
| S9 | `sales-summary.tsx:91-103`: "Kotor − diskon = bersih", lalu baris terpisah "Refund Rp… (sudah tidak termasuk)". Hapus "Refund dicatat di tanggal refund". Samakan `mocks/pos.ts:989-1044` dan rincian per kasir dengan backend | Rincian menjumlah ke angka bersih di mock dan live |
| S31 | `theme/index.ts`: `link` menjadi `#B4500A` (5,13:1), `army` menjadi `#0F6E6A` (6,07:1), `placeholder` menjadi `#5F706D` (5,22:1). `orange` tetap untuk hiasan | Semua teks minimal 4,5:1, juga di atas `surface` |

**S31:** ketiga nilai lolos di putih dan di `surface` (`#F1F3F2`). Tambah tes yang menghitung rasio dari tema supaya tidak turun lagi. Warna ikut berubah di banyak layar, jadi lihat Beranda, Kasir, dan Login di HP sebelum digabung.

### M8 · Alamat, peta, dan persetujuan

| ID | Perubahan | Selesai bila |
|---|---|---|
| S18 | Kirim User-Agent aplikasi di `geocoding.ts:49` (T4), dan pindahkan `locationHint` ke tepat di atas kolom alamat di `address.tsx` | Alamat terisi dari titik. Bila gagal, pesannya terlihat tanpa menggulir |
| S19 | `address.tsx`: bandingkan kota dari `reverseGeocode` dengan kota yang dipilih, lalu beri peringatan yang bisa dilewati. `review.tsx`: tampilkan titik lokasi dan tautan "Lihat di peta" | Tebet dengan titik di Monas (keduanya Jakarta) terlihat di ringkasan; beda kota memunculkan peringatan |
| S21a | `select-field.tsx`: kotak pencarian bila pilihannya lebih dari 10 | Daftar 500 kota tetap mudah dipakai |
| S27b | `outlets/[id].tsx:87`: ganti gambar hiasan dengan koordinat dan "Lihat di peta" lewat `Linking` | Titik asli bisa dibuka |
| S28b | `review.tsx:198` dan `:300`: tautan S&K, serta tarif dari `GET /reference/mdr-tariffs`. Bila tarif gagal dimuat, tulis gagal; jangan menulis angka tetap | Biaya terlihat sebelum mencentang |

User-Agent harus diuji di HP. Bila Android mengabaikan nilai kustom, pencarian dilewatkan melalui backend. Tombol kembali dan foto lama di Revisi sudah ada di versi live, jadi tidak dikerjakan.

**Tes:** `services-extra-geocoding`, `lib-match-city`, `screens-form-errors`.

### M9 · Catatan, unduh QRIS, dan suara

| ID | Perubahan | Selesai bila |
|---|---|---|
| S22a | `export-qr.ts:20`: nama berkas dari nama outlet untuk PNG dan PDF. Tampilkan pesan berhasil setelah menyimpan | "qris-waring-kemanggisan.png" beserta pesan tersimpan |
| S23 | Tambah `note` di `PaymentDetail` dan tampilkan di `transactions/[id].tsx` | Catatan tetap ada setelah lunas |
| S24a | `http.ts`: kirim User-Agent berisi nama aplikasi, versi, dan model HP dari `expo-device`. Backend sudah menyimpannya | Riwayat login menulis model HP, bukan okhttp |
| S29 | `payment-voice-store.ts`: penanda `offered`. Setelah pembayaran QRIS pertama berhasil, tawarkan suara satu kali | Muncul sekali per akun; menolak tidak memunculkannya lagi |

**S22b, simpan langsung ke Galeri (butuh APK baru).** Perlu modul native `expo-media-library` dan izin. Kerjakan bersama APK untuk T3 supaya cukup sekali build. Setelah digabung, jalankan `bash scripts/eas-build.sh` dan perbarui `docs/eas-testing.md`. Sisanya setara Rendah, jadi tidak mendesak.

**Tes:** `services-http`, `services-extra-payment-voice`, `store-qr-banner-voice`.

### Backend

| Paket | ID | Perubahan | Selesai bila |
|---|---|---|---|
| B2 | S8 | `listLowStock`: tambah `p.active = 1`, dan sertakan stok 0 walau batas minimum kosong. Kirim `minStockThreshold: null` apa adanya, karena mapper sekarang mengubah null menjadi 0 | Semua produk aktif yang habis dihitung, yang nonaktif tidak |
| B2 | S23 | `toPayment`: kirim `note` dari `payments.notes`, kecuali untuk `NEEDS_REVIEW` karena kolom itu berisi alasan | Catatan ada di detail setelah lunas |
| B2 | S24 | `listStockHistory`: gabungkan ke `users` dan kirim `actorName`. Notifikasi pembayaran menyebut outlet (NOTIF-03) | Tidak ada UUID di riwayat stok |
| B3 | S7 | Buat SKU unik per outlet bila kosong, di tambah produk dan impor CSV | Dua produk tanpa SKU mendapat SKU berbeda |
| B3 | S21 | Isi `ref_cities` dengan semua kota/kabupaten. Kode yang sudah ada tidak berubah | Outlet lama tetap menampilkan kotanya |

Mobile menampilkan `actorName` dan memakai `actor` bila kosong. Perubahan ini masuk M9.

---

## Aturan pengiriman

1. Cabang baru dari `origin/main` untuk tiap PR. Merge ke `main` langsung mengirim OTA ke channel `preview` (data mock), jadi satu PR harus aman dirilis sendiri. APK staging tidak ikut diperbarui; uji dengan API live perlu APK staging baru.
2. Mobile harus tetap berjalan dengan backend lama. Semua kolom baru bersifat opsional.
3. **PR 1 lebih dulu dari PR backend.** Aplikasi lama membuka status pendaftaran bila menerima tipe notifikasi yang tidak dikenal. Pastikan APK staging penguji sudah memuat `abc3137` sebelum backend mengirim tipe baru.
4. Sebelum PR: `npm run lint`, `npx tsc --noEmit`, dan `npx jest`. Dasar pembandingnya 1.334 tes lulus. Setelah PR dibuka, **tunggu cek `check` di GitHub hijau sebelum merge**; #36 ter-merge saat cek itu gagal dan OTA-nya tidak terbit.
5. Perbarui `docs/project-context.md` di PR 1, PR 3, dan perubahan lain yang mengubah alur.

## Uji di HP sebelum temuan ditutup

- [ ] K1: tiga skenario perlu ditinjau lewat simulator, dengan satu outlet dipilih.
- [ ] K2, S13: cocokkan angka dengan API pada siang hari dan setelah pukul 20.00.
- [ ] S1, S2, S3: mode pesawat di QR pesanan, Mode Kasir, dan Kasir (POS).
- [ ] S6, S17: diskon 150%, lalu bagikan struk pesanan batal.
- [ ] S14: dua outlet, semua menu, lalu tutup dan buka aplikasi.
- [ ] S16, S30, S32: 360dp dengan font 1.3 dan 2.0.
- [ ] S18, S24: alamat terisi dari peta, dan riwayat login menulis model HP.
- [ ] S31: Beranda, Kasir, dan Login di luar ruangan.

Setelah lulus, tandai temuannya selesai di QA_FINDINGS_MOBILE.md beserta commit-nya.
