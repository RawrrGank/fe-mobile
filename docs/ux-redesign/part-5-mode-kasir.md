# Part 5 — Mode Kasir (katalog, keranjang, checkout, transaksi)

Status: Arah A + Riwayat 1 dipilih (18 Des 2026); Part 5 selesai · 18 Des 2026

Sumber: [Laporan audit](../mobile-ux-audit.md) (T-5, T-6, T-7; inventaris `/kasir*`), PRD v2.2 (POS-01–17), [`kasir/index.tsx`](../../src/app/kasir/index.tsx), [`kasir/checkout.tsx`](../../src/app/kasir/checkout.tsx), [`kasir/order/[id].tsx`](../../src/app/kasir/order/%5Bid%5D.tsx), [`cart-lines.tsx`](../../src/components/pos/cart-lines.tsx), [`use-logout.ts`](../../src/hooks/use-logout.ts), [`cart-store.ts`](../../src/store/cart-store.ts).

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2. Template visual: [template-ui.md](template-ui.md).

Cakupan: layar yang dipakai Kasir dan Pemilik di Mode Kasir. Pengaturan katalog sudah dibahas di Part 4, sedangkan Transaksi POS dan Laporan untuk Pemilik ada di Part 6.

## 1. Tujuan pengguna

- **Kasir:** melayani antrean dengan cepat (pilih produk, bayar, kasih kembalian atau QR, lanjut ke pelanggan berikutnya), lalu berganti kasir tanpa membuang pesanan.
- **Pemilik di Mode Kasir:** berjualan sendiri di outlet yang dipilih, lalu kembali ke Beranda POS dengan satu ketukan.
- **Keduanya:** membuka kembali QR yang belum dibayar, membagikan struk, dan refund dalam batas waktu.

## 2. Inventaris dan alur saat ini

| Layar | Isi sekarang | Catatan |
|---|---|---|
| `/kasir` header | Logo, ikon Profil, lalu ikon Keluar (Kasir) atau X (Pemilik). Di bawahnya "Hai, nama" dengan tag lime, outlet atau pemilih outlet, segmen POS/Riwayat, segmen Katalog/Nominal, dan tombol QRIS Statis | Kode: header memakan 5 baris kontrol (±260 dp) sebelum produk pertama tampil. Segmen pill lime bertentangan dengan template |
| `/kasir` Katalog | Cari, chip kategori, grid ubin berbingkai (avatar huruf, nama, harga, stok), bar keranjang gelap melayang | Perangkat: bisa dipakai. Ubin berbingkai membulat terasa "kotak-kotak" |
| `/kasir` Nominal | QR nominal tertanam | Kode: untuk CASHIER di produksi belum tersedia (butuh keputusan PM) |
| `/kasir` Riwayat | 2 kartu ringkasan (tosca dan abu), filter tanggal, chip 6 status, daftar order | Perangkat: order menunggu bisa dibuka kembali |
| `/kasir/checkout` | Notice outlet, baris keranjang dengan stepper, catatan, chip diskon, kartu total, footer Tunai/QRIS. Tunai membuka sheet: chip uang pas atau pecahan, field Uang diterima, kartu kembalian | **T-5** Kode 18 Des: field masih diisi total (`setCash(String(total))`), jadi mengetik 50000 menyambung ke angka lama dan kembalian salah |
| `/kasir/order/[id]` | Status, nominal, kembalian, QR + hitung mundur, Cek status/Batalkan, struk, Bagikan struk, Transaksi baru | **T-6** Kode: "Transaksi baru" memakai `router.replace("/kasir")`, sehingga instance katalog menumpuk dan X Pemilik harus ditekan berkali-kali |
| Ikon Keluar (Kasir) | Di katalog, checkout, dan order | **T-7** Kode: `logout()` langsung jalan tanpa konfirmasi, dan keranjang (memori saja) ikut hilang |

## 3. Prioritas UX

### P1 — Kembalian tunai bisa salah di depan pelanggan (T-5)

- Bukti: **Perangkat** (16 Des: 3800050000, kembalian Rp3.800.012.000) dan **Kode** (18 Des: field masih diisi total).
- Dampak: uang keluar salah dan kepercayaan pelanggan turun.
- Perlu verifikasi: perilaku setelah perbaikan di perangkat Android dengan keyboard angka; apakah backend menolak `cashReceived` yang tidak wajar.

### P2 — Pesanan hilang saat keluar dan X Pemilik macet (T-7, T-6)

- Bukti: **Perangkat** (T-7 satu ketukan logout; T-6 X tiga kali setelah dua transaksi) dan **Kode** (18 Des: keduanya belum berubah).
- Dampak: pesanan harus diulang dan antrean tertahan; Pemilik merasa aplikasi macet.
- Perlu verifikasi: setelah perbaikan, X sekali ketuk setelah ≥3 checkout; konfirmasi hanya muncul saat keranjang berisi (PRD POS-16 tetap butuh akses keluar cepat).

### P3 — Katalog tertutup header yang padat

- Bukti: **Kode** (lima baris kontrol sebelum grid) dan **Perangkat** (ruang produk di layar 844 dp sempit, terutama di huruf 1,5×).
- Dampak: kasir lebih banyak menggulir dan salah ketuk di jam ramai.
- Perlu verifikasi: tinggi nyata di perangkat kecil (360 dp) dan huruf 1,5×.

## 4. Usulan desain

- **Header satu baris:** nama outlet dan kasir di kiri ("Tebet · Dimas"), lalu Riwayat, Profil, dan Keluar/X di kanan. Sapaan dan tag lime dihapus. Pemilik mengganti outlet lewat ketukan nama outlet (sheet).
- **Katalog/Nominal/QRIS Statis** jadi satu baris tab bergaris bawah (bukan pill). QRIS Statis jadi tautan teks. Nominal disembunyikan untuk CASHIER selama belum tersedia.
- **Grid produk datar:** ubin tanpa bingkai, dipisah garis tipis. Jumlah di keranjang ditandai badge tosca dan tombol minus. Habis = teks abu "Habis".
- **Bar keranjang** tetap gelap di bawah (sama dengan FAB QRIS): "3 item · Rp71.000 · Checkout".
- **Checkout:** baris keranjang datar, diskon sebagai satu baris "Tambah diskon" (tautan), total tebal. Tunai membuka **layar keypad** dengan template keypad: mulai kosong, format ribuan, pintasan "Uang pas · Rp71.000 · Rp100.000" sebagai teks tautan, kembalian dihitung langsung. Nilai lebih dari 10× total memunculkan peringatan "Periksa lagi" sebelum Bayar.
- **Keluar (Kasir):** keranjang kosong → langsung keluar (POS-16). Keranjang berisi → dialog "Keluar dan buang 3 item?" dengan pilihan "Tetap di sini" (utama) dan "Buang & keluar".
- **Transaksi baru** kembali ke katalog yang sama (bukan instance baru), sehingga X selalu sekali ketuk ke Beranda POS. Ditandai sebagai perbaikan navigasi, bukan perubahan tampilan.
- **Layar order lunas:** centang + nominal + kembalian besar, struk ringkas, "Bagikan struk" (tautan) dan "Transaksi baru" (utama). QR menunggu: QR besar, hitung mundur, Cek status (tautan), Batalkan (teks merah).

Ketergantungan: Nominal untuk CASHIER (PM), batas wajar `cashReceived` (backend/PM), Riwayat Kasir tetap seperti sekarang kecuali gaya chip (Part 6 menyatukan gaya filter).

## 5. Cakupan Artifact

Kanvas "Mode Kasir — Part 5", artboard `Alur.dc.html` dengan prop `varian` A/B/C dan pembungkus ArahB/ArahC (pola Part 2–4).

- Layar: katalog (header, tab, grid, bar keranjang), checkout, keypad tunai, order lunas, QR menunggu (simulasi bayar), dialog keluar, Riwayat ringkas.
- Tweaks: peran (Kasir/Pemilik), skala huruf, keranjang awal berisi, akun ditangguhkan (Pemilik).
- Data fiktif: outlet Kopi Senja – Tebet, kasir Dimas Pratama, produk dari Part 4 (Kopi Susu Gula Aren Rp22.000, Americano Rp18.000, Cappuccino Rp25.000 stok 4, Matcha Latte habis, Croissant Rp20.000, dll).
- Arah pembanding yang direncanakan: **A** grid ubin datar, **B** daftar baris (lebih banyak produk per layar, cocok untuk katalog panjang), **C** tata letak terbagi dengan keranjang selalu terlihat di bawah grid.

## Tiga arah pembanding

Kanvas: https://claude.ai/artifact/DH273eipP3RKwPjfQzNKPi (artboard Alur = A, ArahB, ArahC).

Bagian yang sama di semua arah:
- **Header satu baris:** outlet tebal dan "Kasir · nama · kode outlet". Ikon di kanan: Profil, lalu Keluar (Kasir) atau X (Pemilik). Pemilik bisa mengetuk nama outlet untuk membuka sheet ganti outlet; keranjang dikosongkan saat outlet diganti.
- **Tab bergaris bawah:** Katalog / (Nominal untuk Pemilik) / Riwayat, dengan QRIS Statis sebagai tautan di ujung kanan. Kategori juga tab teks bergaris bawah.
- **Checkout:** baris keranjang datar dengan − jumlah +, tautan "+ Tambah produk" dan "+ Diskon", total besar, lalu tombol Tunai (garis) dan QRIS (utama).
- **Tunai:** layar keypad (tombol 000 menggantikan kolom kosong). Nominal mulai Rp0 abu dan pintasan berupa teks (Uang pas, pecahan berikutnya). Kembalian tampil langsung. "Kurang Rp…" berwarna merah. "Periksa lagi" kuning muncul bila uang > 10× total dan > Rp200.000. Tombol berbunyi "Bayar · kembalian Rp…".
- **Order:** Lunas memakai centang hijau, nominal, dan kembalian besar tosca. QR menunggu menampilkan hitung mundur dengan tautan Simulasikan bayar / Cek status / Batalkan. Struk ringkas, lalu "Bagikan struk" (tautan) dan "Transaksi baru" (kembali ke katalog yang sama).
- **Keluar (Kasir):** keranjang kosong → langsung keluar. Keranjang berisi → dialog "Keluar dan buang N item?"; tombol utamanya "Tetap di sini" dan aksi merahnya "Buang & keluar".

| Arah | Katalog | Kekuatan | Risiko |
| --- | --- | --- | --- |
| A · Grid datar | 2 kolom tanpa bingkai, dipisah garis tipis; avatar huruf; badge jumlah + tombol minus; bar keranjang gelap melayang | Paling dekat dengan aplikasi; gambar produk nanti muat | ±6 produk per layar |
| B · Daftar baris | Satu baris per produk (nama, stok, harga, tombol +) | ±9 produk per layar; cocok untuk katalog panjang dan huruf 1,5× | Kurang visual; foto produk tidak tampil |
| C · Grid + keranjang terlihat | Grid A, lalu panel keranjang tetap di bawah (isi ringkas, Kosongkan, tombol Checkout + total) | Kasir selalu melihat isi pesanan tanpa membuka checkout | Ruang grid berkurang ±200px |

Pemeriksaan baru lewat membaca kode, belum dirender.

### Revisi bentuk ubin

- Permintaan user: "kembaliin aja pake shape bebas mau rounded atau apa". Ubin produk (A dan C) kembali menjadi **kartu membulat 16px berbingkai** dengan jarak 10px, seperti aplikasi sekarang.
- Ubin yang sudah ada di keranjang memakai bingkai tosca 2px dan latar tosca muda. Produk habis memakai latar abu. Avatar huruf berbentuk kotak membulat 12px.
- Untuk Mode Kasir, bentuk tidak lagi dibatasi aturan "tanpa kotak membulat".

### Revisi kontrol atas: kembali ke gaya aplikasi, sedikit dirapikan

- Permintaan user: Katalog/Riwayat, filter produk, dan QRIS Statis memakai desain aplikasi yang ada, cukup diperbaiki sedikit.
- **Segmen pill** dengan bingkai #DCE5E4 dan pilihan aktif berlatar lime, seperti `styles.seg`/`segOn`. Isinya Katalog / Riwayat; untuk Pemilik ada Nominal di tengah.
- **Perbaikan:** dua baris segmen (POS/Riwayat lalu Katalog/Nominal) digabung jadi satu. Tombol **QRIS Statis** bergaris dengan ikon QR berada di baris yang sama.
- **Cari produk:** kolom pill berbingkai, tinggi 46.
- **Kategori:** chip pill (pilihan aktif lime) dalam satu baris yang digeser horizontal, tidak lagi turun ke baris baru.
- **Riwayat:** kembali memakai dua kartu ringkasan (tosca "Hari ini · POS" dan abu "Dibuat saya"). Filter tanggal dan status menjadi chip pill.
- Perlu dicek di perangkat: tiga segmen Pemilik ditambah QRIS Statis pada huruf 1,5× bisa terlalu sempit.
- **Revisi ringkasan Riwayat:** dua kartu (Hari ini · POS dan Dibuat saya) sering menampilkan angka yang sama sehingga terasa ganda. Sekarang digabung menjadi **satu kartu tosca**:
  - baris atas: "Hari ini · semua kasir", total besar, dan "N transaksi berhasil";
  - di bawah garis tipis: "Kamu Rp… · N trx";
  - tautan bergaris bawah "N menunggu bayar" untuk memfilter order QR yang belum dibayar.
  - Ketergantungan: `kasirSummary` sudah memberi `today` dan `mine`; jumlah menunggu bayar butuh hitungan status PENDING (cek backend).

## Keputusan — Arah A dipilih (18 Des 2026)

Pemilik repo memilih **A · Grid datar**. Untuk Riwayat, diminta 2 contoh lain sebagai acuan. Ketiganya ada di baris kedua kanvas (board Riwayat 1–3, prop `riwayat` = 1/2/3, `mulai` = Riwayat):

| Contoh | Isi | Kelebihan | Risiko |
|---|---|---|---|
| 1 · Kartu ringkasan tosca | Satu kartu: total semua kasir, baris "Kamu", tautan "N menunggu bayar"; chip Hari ini / Semua status | Ringkas, angka utama paling menonjol | Warna tosca penuh bersaing dengan tombol utama |
| 2 · Strip angka + filter status | Tiga angka sejajar (Penjualan, Berhasil, Menunggu) dalam satu kotak bergaris; chip status Semua/Lunas/Menunggu/Dibatalkan yang benar-benar menyaring; baris berikon Rp/QR + pill status | Paling mirip pola daftar transaksi yang sudah ada; filter langsung terlihat | Strip tiga kolom bisa sempit di huruf 1,5× |
| 3 · Punya saya / semua kasir | Segmen Punya saya / Semua kasir; angka besar tanpa kartu; QR "Menunggu bayar" disematkan di atas dengan tombol "Buka QR"; daftar "Selesai" berurut jam | Kasir langsung lihat QR yang perlu ditindaklanjuti; cocok dengan tugas kasir | Butuh data `kasir` per order dari backend untuk filter "Punya saya" |

Data demo: order 0011 (QRIS menunggu) kini atas nama Dimas agar contoh 3 menampilkan kartu menunggu di "Punya saya". Total "Kamu" tidak berubah karena hanya order lunas yang dihitung.

Diperiksa dengan membaca kode dan `node --check` pada logika; belum dilihat tampilannya.

## Keputusan akhir — Arah A + Riwayat 1 (18 Des 2026)

Riwayat memakai contoh 1. Kartu ringkasan tetap tosca (#3DD5D0). Yang diberi warna adalah dropdown filter "Hari ini ▾" dan "Semua status ▾": latar lime #D7E84A, teks #12302D, tebal 700 — sama dengan segmen aktif (Katalog/Riwayat). Tosca muda #E6F8F7 sempat dicoba lalu ditolak karena di luar palet aplikasi. (Sempat salah tafsir: kartu dibuat putih; dibatalkan atas koreksi pemilik repo.) Riwayat 2 dan 3 tetap di kanvas sebagai acuan.

### Revisi warna kartu ringkasan Riwayat (18 Des 2026)

Permintaan: warna lebih menarik dan tiap info bisa dibedakan. Semua warna diambil dari palet aplikasi:

- Kartu dasar tosca #3DD5D0: label "Hari ini · semua kasir" dan total besar.
- Pill putih dengan teks success #0C7A52 dan ikon centang: "N transaksi berhasil".
- Ubin putih: "Kamu" + nominal + jumlah transaksi milik kasir sendiri.
- Ubin lime #D7E84A (tombol): "Menunggu bayar · N QR · Lihat ›". Ubin ini disembunyikan bila tidak ada QR menunggu, dan ubin "Kamu" melebar penuh.

Diperiksa lewat membaca kode; belum dirender.
- Revisi lanjutan: pill "transaksi berhasil", ubin "Kamu", dan ubin "Menunggu bayar" dibuat bersudut tegas (radius 0) atas permintaan pemilik repo. Kartu tosca luar tetap radius 16px.
- Revisi lanjutan: kotak bersudut tegas ditolak ("busuk banget"). Kotak dalam dihapus. Kartu sekarang dua warna: atas tosca #3DD5D0 (label, total, "✓ N transaksi berhasil" sebagai teks biasa), bawah pita gelap #12302D dua kolom — "Kamu" teks putih, "Menunggu bayar · N QR · Lihat ›" teks lime #D7E84A, dipisah garis #4E605E. Pelajaran: bedakan info dengan bidang warna dan tipografi, bukan kotak di dalam kartu.
- Revisi lanjutan: kolom "Menunggu bayar" kini berlatar lime #D7E84A penuh setengah pita (tepi ke tepi, bukan kotak sisipan), teks #12302D, titik peringatan #8A5A00. Kolom "Kamu" tetap di atas pita gelap.
- Revisi akhir kartu: latar gelap dan lime di pita bawah dihapus. Seluruh kartu tosca; baris bawah dipisah garis atas 1px #0F7F7A dan garis tegak #0F7F7A di antara "Kamu" dan "Menunggu bayar". Titik peringatan #8A5A00 tetap sebagai pembeda.
- Garis pemisah (atas dan tegak) diganti putih #FFFFFF atas permintaan pemilik repo.
- Koreksi: yang diminta putih adalah latar baris bawah, bukan garisnya. Baris "Kamu | Menunggu bayar" kini berlatar putih selebar kartu, garis luar dan pemisah tegak #DCE5E4; bagian atas tetap tosca. Titik peringatan #8A5A00 tetap.
