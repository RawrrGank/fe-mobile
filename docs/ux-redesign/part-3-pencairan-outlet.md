# Part 3 — Pencairan dana (settlement) dan outlet

Status: analisis disetujui 18 Des 2026 · **Arah C dipilih** · prototipe di [kanvas Part 3](https://claude.ai/artifact/7fJGCihyheV77qJVy7j4Z7) (artboard ArahC), menunggu persetujuan akhir

Sumber: [Laporan audit](../mobile-ux-audit.md) (inventaris `/settlements`, `/outlets`; M10), PRD v2.2 (STL-01–04, OUT-01–09, BC-47–53), [`settlements/index.tsx`](../../src/app/%28main%29/settlements/index.tsx), [`settlements/[id].tsx`](../../src/app/%28main%29/settlements/%5Bid%5D.tsx), [`settlement-groups.tsx`](../../src/components/home/settlement-groups.tsx), [`outlets/index.tsx`](../../src/app/%28main%29/outlets/index.tsx), [`outlets/[id].tsx`](../../src/app/%28main%29/outlets/%5Bid%5D.tsx), [`outlets/form.tsx`](../../src/app/%28main%29/outlets/form.tsx), [`outlet-otp.tsx`](../../src/components/outlets/outlet-otp.tsx), screenshot `settlement-list`, `settlement-detail`, `home-settlement`, `account`.

Label bukti: **Perangkat** = uji mock 16 Des (sebelum M10; layar outlet belum ada) · **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2. Audit belum punya temuan T-* untuk area ini. Inventaris menilai settlement "Baik" dan outlet "Belum terverifikasi". Karena itu, prioritas di bawah berasal dari telaah kode dan screenshot lama, bukan dari temuan uji perangkat.

## 1. Tujuan pengguna (Pemilik)

- "Uangku sudah cair belum, berapa bersihnya, ke rekening mana, dan dari outlet mana?"
- "Kalau pencairan gagal, apa yang harus kulakukan?"
- Mengelola outlet: melihat QRIS dan rekening tiap outlet, menambah outlet, mengganti rekening, menonaktifkan outlet. Semuanya diverifikasi dengan OTP email (BC-53).

Kasir tidak punya akses ke area ini.

## 2. Inventaris dan alur saat ini

| Layar | Masuk dari | Isi sekarang | Catatan |
|---|---|---|---|
| Beranda tab Settlement | Beranda | Settlement berikutnya, daftar hari ini, "Lihat Semua Settlement" | Sudah dirancang di Part 1 (BerandaA tab Settlement) |
| `/settlements` Semua Settlement | Beranda | Pemilih outlet, kartu "Settlement berikutnya", grup per tanggal | Kode: setiap baris berisi 7 baris info (jam, outlet, jumlah trx, status, bersih, tanggal, bruto, MDR, rekening, waktu) |
| `/settlements/[id]` Detail | Daftar | Kartu outlet + dana bersih + status; 9 baris info; daftar pembayaran berupa kartu | `failureReason` hanya ditampilkan sebagai Notice merah, tanpa langkah lanjut |
| `/outlets` Outlet | Akun → Outlet (Part 1: sheet outlet → Kelola outlet) | Kartu per outlet: nama, status, alamat, kode, NMID, rekening, kasir; tombol Tambah outlet | Batas 10 outlet; Tambah disembunyikan saat ditangguhkan |
| `/outlets/[id]` Detail | Daftar outlet | Data outlet (lokasi berupa lat,lng mentah), Lihat QRIS statis, 3 tombol aksi, kasir, riwayat perubahan | Status Nonaktif memakai warna galat (merah) |
| `/outlets/form` Tambah/Ubah/Ganti rekening/Nonaktifkan/Aktifkan | Daftar/Detail | Satu formulir, tombol "Kirim OTP" → layar OTP → `Alert` "Perubahan tersimpan" | Penolakan (QR/order menunggu, satu-satunya outlet aktif) baru muncul setelah Kirim OTP |

Alur ganti rekening: Detail outlet → Ganti rekening → pilih rekening → Kirim OTP → OTP (email termasking, 6 digit, kirim ulang) → Alert → kembali ke detail.

## 3. Prioritas UX (maksimal 3)

**P1 · Baris settlement terlalu padat, dan settlement gagal tidak memberi jalan keluar**
- Bukti: **Kode**, `SettlementGroups`: setiap baris punya judul, jumlah transaksi, status, dana bersih, lalu 5 baris kunci-nilai. Dengan 5 jadwal sehari × beberapa outlet, satu hari bisa berisi 10–15 baris, masing-masing setinggi ±170 dp. **Perangkat** (`settlement-list`, sebelum M10): jam periode dan "Tanggal settlement/Waktu" ditulis berulang. **Kode**, detail: `failureReason` hanya ditampilkan sebagai teks. Padahal STL-03 menyebut penyebab gagal adalah rekening yang bermasalah, dan solusinya ada di Ganti rekening outlet.
- Dampak: sulit memindai "jam berapa, outlet mana, berapa, berhasil atau tidak". Pemilik yang pencairannya gagal tidak tahu harus ke mana.
- Perlu diverifikasi: tampilan settlement gagal dan "Semua outlet" pada perangkat dengan data M10.

**P2 · Akibat perubahan outlet baru diketahui setelah meminta OTP**
- Bukti: **Kode**, `form.tsx`: Nonaktifkan bisa ditolak (`OUTLET_HAS_PENDING_PAYMENTS`, satu-satunya outlet aktif) setelah tombol Kirim OTP ditekan. Peringatan cetak ulang QRIS memakai `Alert` native. Tombol berlabel "Kirim OTP" tanpa menyebut email tujuan. Konfirmasi selesai juga hanya `Alert("Perubahan tersimpan")`.
- Dampak: pemilik mengisi, meminta OTP, lalu ditolak. Hasil perubahan (misalnya rekening baru berlaku mulai jadwal berikutnya) tidak diringkas.
- Perlu diverifikasi: apakah backend punya pengecekan awal (preflight) penonaktifan. Saat ini hanya diketahui dari galat saat request.

**P3 · Data outlet ditampilkan mentah dan aksinya sama berat**
- Bukti: **Kode**, `outlets/[id].tsx`: lokasi berupa angka lat,lng. Riwayat perubahan menampilkan kunci seperti "Kode kota". Tiga tombol (Ubah, Ganti rekening, Nonaktifkan) tampil berurutan dengan bobot yang hampir sama, dan Nonaktifkan tidak dibedakan sebagai aksi berisiko. Badge Nonaktif berwarna merah galat, padahal itu status normal (BC-50). Kartu daftar outlet memuat 7 informasi sekaligus.
- Dampak: sulit membedakan informasi penting (status, rekening, QRIS) dari data teknis.
- Perlu diverifikasi: semua layar outlet belum pernah diuji pada perangkat.

## 4. Usulan desain

**Settlement**
- Baris ringkas: `14.00 · Tebet` / `4 transaksi · ke BNI ••4821` di kiri; `Rp203.800` dan status di kanan. Bruto dan MDR pindah ke detail. Dikelompokkan per tanggal dengan total bersih per hari.
- Jadwal di atas daftar: "Berikutnya 17.00 WIB · Rp186.500 menunggu", dengan rincian per outlet (memakai `byOutlet`). Lima slot jadwal ditampilkan sebagai satu baris teks, bukan kotak.
- Gagal: baris diberi tanda merah "Gagal · akan dicoba lagi 17.00". Detail menampilkan alasan dalam bahasa awam serta aksi **Ganti rekening outlet** (langsung ke form outlet) dan Hubungi Merchant Care. Dana yang gagal tetap tampil sebagai "menunggu" di jadwal berikutnya (STL-03).
- Detail: dana bersih besar → rumus Bruto − MDR = Bersih → rekening tujuan dan pemilik → periode "11.00–14.00 WIB, 18 Des" (satu baris) → daftar pembayaran sebagai baris (jam, sumber, nominal) yang bisa diketuk ke detail transaksi (Part 2).

**Outlet**
- Daftar: baris per outlet berisi nama · Utama, alamat singkat, dan teks status (Aktif atau Nonaktif dengan warna netral). Tidak ada kartu bertumpuk. "Tambah outlet (3/10)" ditempatkan di header atau di bawah.
- Detail: ringkasan di atas (status, QRIS statis dengan Lihat/Unduh, rekening pencairan dengan aksi **Ganti**). Data outlet dalam satu daftar dengan aksi **Ubah**. Lokasi ditampilkan sebagai alamat dan pratinjau peta, bukan angka. Kasir ditampilkan sebagai daftar. Riwayat perubahan memakai kalimat ("Rekening diganti ••7710 → ••4821 · Rina · 17 Des 14.20 · OTP"). **Nonaktifkan outlet** ditaruh paling bawah sebagai tautan merah.
- Form dengan pengecekan awal (preflight): sebelum OTP, tampilkan ringkasan "Yang akan berubah" dan akibatnya:
  - Ganti rekening: dana menunggu Rp118.200 akan masuk ke rekening baru pada 17.00.
  - Nonaktifkan: QRIS statis tetap menerima; kasir tidak bisa login; Terima Pembayaran tidak tersedia.
  - Jika ada QR atau order yang masih menunggu, aksi diblokir sejak awal dengan tautan "Lihat 1 QR menunggu" (ke Part 2).
  - Tombol: "Kirim kode ke r•••@gmail.com".
- OTP: layar penuh dengan ringkasan perubahan, 6 kotak, hitung mundur, kirim ulang. Setelah berhasil: layar "Perubahan diterapkan" berisi ringkasan dan Kembali ke outlet, bukan Alert.
- 🆕 **Usulan perlu persetujuan PM**: total bersih per hari di daftar settlement; label "akan dicoba lagi" pada settlement gagal; pengecekan awal penonaktifan di sisi klien sebelum OTP.
- **Bergantung pada backend**: endpoint preflight penonaktifan, atau `GET /payments?status=PENDING&outletId=` dipakai sebagai pengganti. Juga perlu dipastikan apakah `failureReason` sudah berupa teks untuk pengguna atau masih kode.

**Status yang dicakup**: memuat, gagal memuat + Coba lagi, kosong ("Belum ada pencairan. Pembayaran yang berhasil dicairkan 5× sehari"), settlement gagal, outlet nonaktif, batas 10 outlet, akun ditangguhkan (aksi outlet disembunyikan, data tetap terbaca), OTP salah/kedaluwarsa, rekening tidak tersedia.

## 5. Cakupan Artifact (Tahap 2)

Satu prototipe interaktif 390×844 bergaya Beranda Arah A, dengan 3 arah pembanding seperti Part 1/2:
- Semua Settlement → Detail settlement (berhasil dan gagal) → Ganti rekening outlet.
- Outlet: daftar → detail → Ganti rekening / Nonaktifkan (dengan pengecekan awal dan diblokir oleh QR menunggu) → OTP (kode demo 123456) → Perubahan diterapkan.
- Tweaks: ukuran huruf 1,0×/1,5×, pemilih outlet (Semua/satu), ada settlement gagal, akun ditangguhkan.
- Tambah dan Ubah outlet hanya sampai ringkasan form (peta dan pemilih kota tidak diprototipekan), kecuali diminta.

Data fiktif: Kopi Senja Tebet (BNI ••4821), Bintaro (••7710), Kemang (nonaktif). Settlement 18 Des 08.00/11.00/14.00. Satu settlement Bintaro 11.00 gagal karena rekening nonaktif.

## Tiga arah pembanding — 18 Des 2026

Ketiga arah memakai gaya Part 1/2: baris datar dan garis pemisah, tanpa kartu atau tombol kotak membulat. Bagian **Outlet** sama di ketiganya:
- daftar baris;
- detail dengan rekening pencairan dan aksi Ganti, QRIS statis, data outlet, kasir, riwayat perubahan berupa kalimat, dan tautan Nonaktifkan di paling bawah;
- layar perubahan dengan ringkasan "Yang akan berubah";
- pemblokiran sejak awal jika masih ada QR menunggu, atau jika outlet itu satu-satunya yang aktif;
- tombol "Kirim kode ke r•••@gmail.com";
- layar OTP (kode demo 123456, galat sisa percobaan, kirim ulang);
- layar "Perubahan diterapkan".

Perbedaannya hanya pada **daftar settlement**:

| Arah | Susunan daftar | Settlement gagal | Kelebihan | Risiko |
|---|---|---|---|---|
| **A · Per tanggal** | Blok "Settlement berikutnya 17.00" (total dan rincian per outlet), lalu grup Hari ini/Kemarin dengan total cair per hari. Baris: "14.00 · Bintaro / 3 transaksi · ke ••7710". | Baris bertitik merah di atas daftar, ditambah peringatan "akan gagal lagi" di rincian jadwal berikutnya | Paling dekat dengan aplikasi sekarang; cocok untuk mencocokkan dengan mutasi bank per hari | Dengan banyak outlet, satu hari bisa berisi 15 baris |
| **B · Per outlet** | Satu bagian per outlet (rekening tujuan, jumlah menunggu jadwal berikutnya, riwayat). Detail outlet juga memuat bagian **Pencairan**. | Ditampilkan di bagian outlet yang bermasalah, dengan aksi Ganti rekening | Sesuai model data (settlement per outlet, STL-01), dan masalah langsung terlihat di outlet yang tepat | Sulit melihat total uang masuk per hari dari semua outlet |
| **C · Linimasa jadwal** | Lima jam jadwal (08.00–20.00) dalam satu garis waktu dengan pilihan Hari ini/Kemarin. Jadwal yang sudah lewat menampilkan hasil per outlet, 17.00 menampilkan yang menunggu, 20.00 "Belum berjalan". | Baris merah di atas daftar, dan baris "Perlu tindakan" di jadwal 17.00 | Menjelaskan konsep 5× sehari secara visual; mudah melihat jadwal berikutnya | Paling jauh dari aplikasi sekarang; riwayat lama perlu digulir per hari |

Data contoh: settlement Bintaro 14.00 gagal karena rekening ••7710 tidak aktif. Setelah rekening diganti ke ••9902 lewat OTP, detail settlement menampilkan "Rekening sudah diganti… ikut settlement 17.00".

## Keputusan — Arah C dipilih (18 Des 2026)

User memilih **Arah C (linimasa jadwal)**.

- Tambahan: ringkasan di atas linimasa, yaitu **"Sudah cair hari ini"** (hanya settlement berhasil) dan **"Berikutnya 17.00 WIB"** (jumlah menunggu). Saat Kemarin dipilih, hanya total cair yang ditampilkan.
- Bagian Outlet, layar perubahan dengan ringkasan dampak, OTP, dan Perubahan diterapkan tetap seperti pada perbandingan.

Masih menunggu keputusan:
- **PM:** linimasa sebagai pengganti daftar settlement sekarang; total cair per hari; label "Perlu tindakan" dan "diulang 17.00"; pemblokiran sebelum OTP.
- **Backend:** apakah ada endpoint untuk mengecek dulu sebelum menonaktifkan outlet (sementara bisa memakai daftar QR/order PENDING per outlet); apakah `failureReason` sudah berupa teks untuk pengguna; dan untuk riwayat yang lebih lama, `GET /settlements` perlu filter tanggal agar linimasa bisa dimuat per hari.
- Belum diprototipekan: pemilih tanggal selain Hari ini/Kemarin, serta formulir Tambah dan Ubah outlet.
