# Part 1 — Beranda Pemilik dan navigasi utama

Status: analisis disetujui 18 Des 2026 · prototipe dibuat 18 Des 2026, menunggu tinjauan · [Prototipe Part 1](https://claude.ai/artifact/Ky6pT9xrrGY3V5MMis3tL6)

Sumber: [Laporan audit](../mobile-ux-audit.md), [Handoff audit](../mobile-ux-audit-handoff.md), [Project context](../project-context.md), [`home.tsx`](../../src/app/%28main%29/home.tsx), [`qris.tsx`](../../src/components/payments/qris.tsx), screenshot `home`, `home-2`, `home-settlement`, `big-home`, `qris-static` (folder bukti audit, di luar repo).

> **Catatan versi.** Kode Beranda sudah berubah sejak uji perangkat 16 Des. Tombol "Terima Pembayaran" kini ada di kartu ringkasan dan label outlet di dalam kartu sudah dihapus. Bagian yang menyangkut perubahan itu hanya didukung telaah kode.

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **Screenshot** = berkas bukti audit · **PRD** = PRD v2.2.

## 1. Tujuan pengguna

| | |
|---|---|
| Pengguna | Pemilik (OWNER). Kasir tidak pernah masuk ke Beranda; layout `(main)` mengalihkannya ke `/kasir`. |
| Tugas | (a) Tahu kondisi usaha hari ini: uang masuk, jumlah transaksi, dan pembayaran terakhir. (b) Tahu kapan dana cair. (c) Mulai menerima pembayaran secepatnya. (d) Pindah ke Mutasi, Settlement, POS, Notifikasi, Akun, atau Outlet. |
| Tanda berhasil | Tanpa menggulir, Pemilik bisa menjawab: berapa uang masuk hari ini dan dari outlet mana; kapan dana berikutnya cair; tombol mana yang ditekan untuk menagih pelanggan di depannya. Semua tetap terbaca dengan huruf 1,5×. |

## 2. Inventaris dan alur saat ini

| Item | Jenis | Titik masuk | Fungsi | Bukti |
|---|---|---|---|---|
| Header: logo + pill outlet | Kontrol | Beranda | Membuka sheet "Pilih outlet". Pilihan berlaku juga di Mutasi, Settlement, Transaksi POS, Laporan, dan Akun Kasir karena store-nya sama. | Kode, Screenshot |
| Sheet "Pilih outlet" | Bottom sheet | Pill outlet | Semua outlet + daftar outlet, akhiran "(Nonaktif)" | Kode (belum diuji perangkat) |
| Sapaan + Notifikasi + Akun | Ikon 44 dp | Beranda | Notifikasi (badge belum dibaca), Akun | Perangkat |
| Tab Transaksi / Settlement | Segmented | Beranda | Mengganti seluruh isi halaman | Perangkat |
| Kartu "Transaksi hari ini" | Kartu | Tab Transaksi | Total, mata, jumlah transaksi, Terima Pembayaran, Lihat Semua Transaksi | Perangkat (tanpa Terima Pembayaran); Kode |
| Promo POS / pintasan POS | Kartu | Tab Transaksi | Nonaktif: "Aktifkan". Aktif: Kasir, Produk, Laporan, Menu POS. | Perangkat (promo); Kode (pintasan) |
| Grafik "Uang masuk 7 hari" | Kartu | Tab Transaksi | 7 batang + total | Perangkat 1,0× dan 1,5× |
| Transaksi terakhir (5) | Daftar | Tab Transaksi | Jam · outlet · sumber · pembayar, lalu ke detail | Perangkat |
| Kartu "Total settlement terakhir" | Kartu | Tab Settlement | Nominal, jumlah transaksi, Lihat Semua Settlement | Perangkat |
| Ikon info → sheet "Jadwal settlement" | Bottom sheet | Tab Settlement | Slot jam WIB, estimasi MDR, rekening | Perangkat |
| FAB QRIS | Tombol mengambang | Selalu tampil | → `/qris` statis | Perangkat |
| `/qris` statis | Layar | FAB | QR outlet, pemilih outlet, Unduh/Bagikan, footer "Buat QRIS Dinamis" | Perangkat, Kode |
| `/qris?mode=amount` | Layar | Terima Pembayaran / footer QRIS | Judul "QRIS Dinamis", keypad, "Buat QR" | Kode; perangkat lewat footer |
| Ditangguhkan | Notice | Status merchant | Terima Pembayaran dan pintasan Kasir disembunyikan; FAB tetap tampil | Kode |
| Gagal memuat | `Alert` | Muat Beranda | Dialog "Gagal memuat beranda", lalu "Data transaksi belum tersedia" tanpa coba lagi | Kode |

Alur utama sekarang: Login → Beranda (tab Transaksi) → baca total → menagih lewat **Terima Pembayaran** (formulir "QRIS Dinamis") **atau** FAB **QRIS** (QR statis → "Buat QRIS Dinamis") → cek dana: tab Settlement → ikon info untuk jadwal → Lihat Semua Settlement.

## 3. Prioritas UX

### P1 · Ringkasan dan grafik pecah, FAB menutupi isi saat huruf besar (T-17)

- **Kapan:** huruf 1,5×. Judul grafik menempel ke total ("Uang masuk 7 hariRp3.043.000"), label batang terpotong ("248r…"), FAB menutupi label hari dan keterangan. Pada 1,0× FAB juga menutupi baris pertama Transaksi terakhir saat digulir.
- **Dampak:** angka utama sulit dibaca, terutama bagi pengguna huruf besar.
- **Bukti:** Perangkat (`big-home.png`, `home.png`). Kode: header grafik `flexDirection: row` tanpa wrap; FAB `position: absolute` dengan spacer 80 dp hanya di ujung daftar.
- **Perlu diverifikasi:** kartu terbaru (dengan Terima Pembayaran) pada 1,5×, iOS, layar < 360 dp.

### P2 · Dua pintu menuju QR, tiga nama untuk hal yang sama (HOME-01 / QR-09, keputusan PM "Aksi utama Home")

- **Kapan:** Pemilik ingin menagih. "Terima Pembayaran" membuka layar berjudul "QRIS Dinamis"; FAB "QRIS" membuka QR statis dengan footer "Buat QRIS Dinamis". Tidak ada penjelasan perbedaan: nominal terisi dan berlaku 15 menit, atau QR tetap dan pelanggan mengetik nominal.
- **Dampak:** salah pilih jenis QR, atau tiga layar untuk tugas satu ketukan.
- **Masalah ikutan (Kode):** Back header dari formulir nominal yang dibuka lewat Terima Pembayaran mendarat di QR statis, bukan Beranda. Back Android ke Beranda dan membuang nominal (T-8, Perangkat). Dibahas di Part 2.
- **Outlet tersembunyi (Kode):** dengan "Semua outlet", QR statis diam-diam memakai outlet utama; QR dinamis hanya terpilih otomatis bila outlet aktif tepat satu.
- **Perlu diverifikasi:** keputusan PM; perilaku saat ditangguhkan (FAB tetap tampil) belum diuji perangkat.

### P3 · Konteks outlet dan titik masuk tersebar

- **Kapan:** pill outlet mengubah data di enam layar tanpa menjelaskannya. Outlet hanya bisa dicapai lewat Akun. Settlement tersembunyi di tab yang mengganti seluruh halaman; jadwal pencairan baru terlihat setelah dua ketukan. Mutasi berupa tombol outline di dalam kartu.
- **Dampak:** salah membaca angka (mengira satu outlet padahal semua, atau sebaliknya). Pertanyaan "kapan uang cair" tidak terjawab di layar pertama.
- **Bukti:** Perangkat (tab, pill); Kode (store outlet bersama, entri Outlet di Akun, gagal muat memakai `Alert`). Sheet outlet belum diuji perangkat.
- **Asumsi:** frekuensi pindah outlet dan jumlah outlet per Pemilik belum diketahui.

## 4. Usulan desain

Urutan isi Beranda, satu layar gulir tanpa tab:

1. **Header.** Logo · Notifikasi dengan badge · Akun. Pill outlet pindah ke baris sendiri selebar layar: "Data dari: Semua outlet ▾", boleh turun baris.
2. **Kartu "Uang masuk hari ini".** Label mengikuti PRD HOME-01 (sebelumnya "Transaksi hari ini" padahal isinya total QRIS berhasil). Nominal + mata, jumlah transaksi berhasil, tanggal. Susunan vertikal.
3. **Dua aksi penerimaan pembayaran** menggantikan FAB:
   - **Terima Pembayaran** — "Ketik nominal · QR berlaku 15 menit" (utama).
   - **QRIS Outlet** — "QR tetap · pelanggan ketik nominal" (sekunder).
   - Keduanya menyebut outlet yang dipakai. Jika "Semua outlet" dan outlet aktif > 1, muncul sheet "Pilih outlet untuk QR ini" dulu.
4. **Kartu "Pencairan berikutnya"** menggantikan tab Settlement: jam berikutnya, estimasi dana bersih, rekening termasking, tautan Jadwal dan Riwayat. Data sudah ada di `settlements.upcoming` (`pendingNet`, `nextSettlementAt`, `account`), tanpa perubahan backend.
5. **Pintasan** grid 4: Mutasi · Settlement · Kasir/POS · Outlet. POS nonaktif → "Aktifkan POS". POS aktif → baris ke-2 Produk · Laporan · Menu POS (HOME-02).
6. **Grafik 7 hari.** Judul dan total ditumpuk; label nilai hanya pada batang hari ini dan batang yang diketuk.
7. **Transaksi terakhir (5).** Jam · outlet · sumber, status berupa label + warna.

**Sheet outlet** (pola untuk Part 3 dan 6): judul "Lihat data dari", keterangan "Pilihan ini juga berlaku di Mutasi, Settlement, dan Laporan", outlet nonaktif berbadge, tautan "Kelola outlet →" (titik masuk Part 3). Memilih data dipisahkan dari mengatur outlet.

| Kondisi | Perilaku usulan |
|---|---|
| Memuat | Skeleton per kartu; aksi pembayaran tetap bisa diketuk |
| Gagal per bagian | Notice di kartu + "Coba lagi", menggantikan `Alert` |
| Belum ada transaksi | "Rp0 · belum ada pembayaran hari ini" + dorongan ke Terima Pembayaran |
| Outlet nonaktif dipilih | Data tetap tampil; Terima Pembayaran meminta outlet aktif; QRIS Outlet tetap bisa |
| Ditangguhkan | Notice; Terima Pembayaran nonaktif dengan alasan. QRIS Outlet: perlu keputusan PM |
| POS nonaktif / aktif | Ubin "Aktifkan POS" / pintasan POS |
| Huruf 1,5× | Baris boleh turun, tanpa elemen mengambang, nominal tidak terpotong |

### Bergantung pada keputusan

- **PM:** FAB diganti dua aksi di konten, label "QRIS Outlet", tab Settlement dihapus.
- **PM:** perilaku QRIS Outlet saat merchant ditangguhkan.
- **Usulan baru:** kartu "Pencairan berikutnya" dan sheet "pilih outlet dulu" (data sudah ada).
- **Backend:** tidak ada perubahan untuk Part 1.

## 5. Cakupan Artifact

Prototipe ponsel ±390 dp dengan sakelar demo: huruf 1,0× / 1,5×, POS aktif/nonaktif, ditangguhkan, gagal muat, jumlah outlet (1 atau 3, satu nonaktif).

1. Membaca Beranda pada 1,5×, dengan pembanding "Sekarang" dari `big-home.png` (T-17).
2. Ganti outlet lewat sheet "Lihat data dari"; angka, grafik, daftar berubah; tautan "Kelola outlet".
3. Menagih saat "Semua outlet": Terima Pembayaran → pilih outlet aktif → formulir nominal (titik masuk Part 2). QRIS Outlet → QR statis outlet terpilih.
4. Kondisi: gagal muat dengan coba lagi, POS nonaktif, ditangguhkan.
5. Titik masuk saja: Mutasi, Settlement, Notifikasi, Akun, Kelola outlet, POS.

**Arah visual:** token aplikasi saat ini — teal `#3DD5D0` / tealDark `#0F7F7A`, lime `#D7E84A`, ink `#12302D`, Plus Jakarta Sans, kartu radius 16, status label + warna, teks bantu `muted` (T-21). Akan disesuaikan bila desain login/onboarding/status yang disetujui dilampirkan.

## Catatan untuk part berikutnya

- **Part 2:** Back header dari formulir nominal (via Terima Pembayaran) mendarat di QR statis; T-8 Back Android membuang nominal; T-1 pemulihan QR perlu kontrak backend (`qrString` + `validityPeriod` saat PENDING).
- **Part 3:** sheet outlet di Beranda memberi tautan "Kelola outlet"; pertahankan pemisahan "lihat data" vs "atur outlet".
- **Part 6:** pakai ulang pola sheet "Lihat data dari".

## Prototipe

[Kanvas Part 1](https://claude.ai/artifact/Ky6pT9xrrGY3V5MMis3tL6) berisi dua artboard:

- **Usulan · Beranda Pemilik (interaktif).** Panel kondisi demo (huruf 1,0×/1,5×, 1 atau 3 outlet, POS, ditangguhkan, gagal muat) dan ponsel 390 dp. Bisa dicoba: sheet "Lihat data dari", Terima Pembayaran dengan pilih outlet + keypad, QRIS Outlet, sheet jadwal pencairan, grafik yang batangnya bisa diketuk, sembunyikan nominal, serta layar titik masuk berlabel part.
- **Sekarang · T-17.** Screenshot perangkat `big-home.png` (huruf 1,5×) sebagai pembanding.

Data outlet fiktif: Kopi Senja – Tebet, Bintaro (aktif), Kemang (nonaktif). Label sumber pembayaran di prototipe memakai istilah usulan: QRIS Outlet, Terima Pembayaran, Kasir.

## Revisi 1 — masukan 18 Des 2026

**Masukan:** versi awal terasa "terlalu AI", dan "Transaksi hari ini" hilang (label diganti "Uang masuk hari ini").

**Tindak lanjut:** label "Transaksi hari ini" dipakai lagi di semua arah. Istilah aksi kembali memakai istilah aplikasi: **Terima Pembayaran** dan **QRIS Statis**. Ornamen generik dikurangi: ubin ikon, badge, teks penjelas di setiap tombol, dan panah. Tiga arah pembanding ada di baris kedua [kanvas Part 1](https://claude.ai/artifact/Ky6pT9xrrGY3V5MMis3tL6). Ukuran huruf 1,0×/1,5× bisa diganti lewat Tweaks tiap artboard.

| Arah | Inti | Kelebihan | Risiko / keputusan |
|---|---|---|---|
| **A · Evolusi** | Struktur aplikasi sekarang: tab Transaksi/Settlement, kartu teal. FAB dihapus; Terima Pembayaran dan QRIS Statis berdampingan di kartu, dengan satu kalimat pembeda. Judul grafik ditumpuk. | Perubahan kode paling kecil; pengguna lama tidak perlu belajar ulang. Menyelesaikan T-17. | Settlement masih di balik tab (P3 hanya sebagian teratasi). |
| **B · Aksi di atas, buku kas di bawah** | Header gelap berisi Transaksi hari ini dan dua tombol besar. Di bawahnya baris Settlement 17.00, ringkasan 7 hari (grafik mini), POS, lalu daftar "Masuk hari ini" bergaya buku kas (jam di kiri, tanpa ikon). | Aksi menagih dan angka utama langsung terlihat; tampilan bank yang tegas. | Grafik penuh pindah ke layar detail (ANL-05 bersifat S); butuh layar baru untuk grafik. |
| **C · Navigasi bawah + per outlet** | Bottom nav: Beranda, Mutasi, QRIS (tengah), Settlement, Akun. Tombol QRIS membuka sheet pilihan Terima Pembayaran / QRIS Statis. Transaksi hari ini dengan rincian per outlet. | Navigasi utama selalu terlihat (P3); tombol QR menempel di bar, tidak menutupi isi (T-17); cocok untuk Pemilik multi-outlet. | Perubahan navigasi terbesar (keputusan PM). Aksi menagih jadi dua ketukan. Label nav dibatasi 13 px pada huruf 1,5×. |

**Keputusan 18 Des 2026:** user memilih **Arah A** dengan sedikit perbaikan.

## Revisi 2 — Arah A terpilih, dengan perbaikan

Artboard **"Arah A terpilih · prototipe Part 1"** di [kanvas](https://claude.ai/artifact/Ky6pT9xrrGY3V5MMis3tL6) (baris pertama, kanan) menjadi prototipe utama Part 1.

**Dipertahankan dari aplikasi:** logo + pill outlet, sapaan + notifikasi + akun, tab Transaksi/Settlement, kartu teal "Transaksi hari ini" dengan nama outlet (seperti bundel uji 16 Des), promo POS, grafik 7 hari, Transaksi terakhir.

**Perbaikan atas kekurangan Arah A:**

| Kekurangan | Perbaikan | Rujukan |
|---|---|---|
| FAB QRIS menutupi isi, grafik pecah pada 1,5× | FAB dihapus. Terima Pembayaran ("Nominal dari kamu · 15 menit") dan QRIS Statis ("Nominal dari pelanggan") berdampingan di kartu dan turun baris saat huruf besar. Judul dan total grafik ditumpuk. Label nilai hanya pada hari ini dan batang yang diketuk. | T-17, HOME-01 |
| Settlement tersembunyi di balik tab | Baris "Settlement berikutnya · 17.00 WIB · ± Rp…" di tab Transaksi membuka tab Settlement. Tab Settlement berisi estimasi berikutnya + slot jadwal, total terakhir, dan daftar settlement hari ini. | P3 |
| Pill outlet tanpa konteks | Sheet "Pilih outlet": keterangan bahwa pilihan juga berlaku di Mutasi, Settlement, Transaksi POS, dan Laporan; status nonaktif; tautan Kelola outlet (Part 3). | P3, OUT-09 |
| QR diam-diam memakai outlet utama | Saat Semua outlet dan outlet aktif > 1, kedua tombol menanyakan outlet dulu. Outlet nonaktif tidak bisa membuat QR bernominal, tetapi QR statisnya tetap bisa dibuka. Layar QR punya tombol Ganti outlet. | P2, QR-09 |
| Back dari formulir nominal ke QR statis | Back dari Terima Pembayaran dan QRIS Statis kembali ke Beranda. | P2, T-8 (Part 2) |
| Kondisi khusus | Gagal muat → "—" + Coba lagi per kartu (menggantikan `Alert`). Ditangguhkan → notice + Terima Pembayaran nonaktif dengan alasan. POS aktif → pintasan Kasir, Produk, Laporan, Menu POS. Outlet tanpa transaksi → pesan kosong. | — |

Kondisi demo diubah lewat Tweaks artboard: ukuran huruf, jumlah outlet, POS aktif, ditangguhkan, gagal muat.

Masih menunggu keputusan PM: posisi aksi QR di kartu (pengganti FAB) dan perilaku QRIS Statis saat ditangguhkan (prototipe: tetap bisa dibuka).

## Revisi 3 — diselaraskan dengan Part 2 (18 Des 2026)

Masukan saat Part 2: tombol kotak membulat terasa "terlalu AI", dan QRIS sebaiknya kembali seperti di aplikasi. Perubahan di prototipe BerandaA:

- Tombol **Terima Pembayaran** dan **QRIS Statis** yang berdampingan dihapus.
- **Terima Pembayaran** kini berupa baris datar di dalam kartu Transaksi hari ini (ikon QR, keterangan, chevron). Saat akun ditangguhkan, baris ini diredupkan dan tidak bisa diketuk.
- **QRIS Statis** dibuka lewat tombol mengambang **"QRIS"** di bawah tengah: pil gelap, sama seperti `styles.fab` di `home.tsx`.
- **Lihat Semua Transaksi** dipindah ke kanan judul **Transaksi terakhir**.
- Ruang di bawah daftar ditambah dan toast dinaikkan, agar tidak tertutup tombol QRIS.
- Layar nominal Terima Pembayaran memakai template yang sama dengan Part 2 (18 Des 2026): outlet berupa baris datar, nominal di tengah, keypad selebar layar di bawah tanpa garis dan tanpa kotak, lalu tombol Buat QR.

## Revisi 4 — kurangi bentuk membulat dan info (18 Des 2026)

Feedback user: Part 1 masih terlalu banyak bentuk membulat dan terlalu banyak info. Jadwal yang sudah selesai sebaiknya memakai tosca tua seperti wondr.

- Tab Transaksi/Settlement: dari pil kuning menjadi **tab bergaris bawah** tosca tua `#0F6E6A`.
- Settlement berikutnya, promo Kasir (POS), dan pintasan POS menjadi **baris datar** dengan garis pemisah, tanpa latar atau kotak. Tautan Aktifkan memakai tosca tua.
- Grafik Uang masuk 7 hari: kartu berbingkai dilepas, menjadi bagian datar.
- Kartu Transaksi hari ini tetap ada (radius 16 → 12).
- Tab Settlement:
  - Kartu dilepas, dan subjudul dipersingkat menjadi "Estimasi dari N transaksi" (rekening tujuan tidak ditampilkan di sini).
  - Jadwal tanpa chip: **08.00 ✓ · 11.00 ✓ · 14.00 ✓** dalam teks tosca tua, **17.00 berikutnya** tebal dengan garis bawah, 20.00 abu.
  - Kartu "Total settlement terakhir" dihapus karena mengulang daftar. "Lihat Semua Settlement" pindah ke kanan judul Settlement hari ini.
- **Revisi 4 dibatalkan atas permintaan user**, kecuali jam settlement. Beranda kembali ke Revisi 3: tab pil, kartu settlement, promo, pintasan, grafik berbingkai, kartu Total settlement terakhir, dan keterangan rekening. Yang dipertahankan hanya baris jam settlement: **08.00 ✓ · 11.00 ✓ · 14.00 ✓** dalam teks tosca tua `#0F6E6A`, **17.00 berikutnya** tebal bergaris bawah, 20.00 abu, tanpa chip.
- Jam settlement kini **satu baris berbentuk stepper**: 5 titik dihubungkan garis. Jadwal selesai berupa titik tosca tua penuh dengan centang, dan garisnya ikut tosca tua. 17.00 berupa cincin tosca dengan label kecil "berikutnya". 20.00 berupa cincin abu. Jam ditulis di bawah titik.
- Kotak abu Settlement berikutnya dan kotak oranye Kasir (POS) dinilai "terlalu AI". Settlement berikutnya kini menjadi **baris di dalam kartu Transaksi hari ini** (ikon jam, di bawah Terima Pembayaran). Kasir (POS) kini menjadi **baris putih** dengan ikon toko bergaris tosca, garis atas dan bawah, dan tautan Aktifkan tosca tua.
