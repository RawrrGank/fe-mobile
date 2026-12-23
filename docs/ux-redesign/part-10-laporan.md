# Part 10 · Laporan (3 tab)

Tanggal: 22 Des 2026
Kanvas: https://claude.ai/artifact/Y5zXyseECefYsMQLJN57AD (Main = audit, ArahA/B/C = usulan, bisa diklik)

## Sumber

- `src/components/reports/*` (layar Laporan gabungan: Uang masuk, Penjualan, Transaksi)
- `src/components/pos/sales/*` (isi tab Penjualan dan Transaksi)
- `docs/ux-redesign/template-ui.md`, `part-6-pemantauan-penjualan.md`
- Screenshot build web mode mock, lebar 390 px

## Temuan

### P1, melanggar template

| Kode | Temuan | Perbaikan |
|---|---|---|
| G2 | Uang masuk memakai kartu dengan pita gelap (ditolak 18 Des), sedangkan Penjualan memakai pola Part 5 | Satu pola: atas tosca, bawah putih, garis `#DCE5E4` |
| G3 | Warna baru `chartSoft #8FD3CF`, `statOnDark`, `warningInk #6B4600`; pilihan sheet memakai `infoBg` | Hapus token baru; batang tosca `#3DD5D0`, pilihan lime |
| P1 | Stok menipis berupa kotak kuning membulat di posisi paling bawah | Bagian "Perlu perhatian" berupa baris datar + titik status, dekat atas |
| U1 | Tombol panah kotak di grafik harian | Ketuk batang langsung; nilai di kanan judul |

### P2, hierarki

| Kode | Temuan | Perbaikan |
|---|---|---|
| G1 | Kontrol memakan ±190 px; rentang tanggal ditulis 2× | Chip periode memuat tanggal ("7 hari · 16–22 Des"); baris caption dihapus |
| G4 | Ada tiga warna tautan (oranye "Rekap"/"Lihat 5 teratas", tosca) | Semua tautan sekunder memakai tosca tua `#0F6E6A` |
| G5 | Angka disajikan tanpa cerita atau aksi | Kalimat sorotan (hari terlaris, jam ramai, stok habis) yang bisa diketuk |
| P2 | "QRIS di luar kasir" mengulang tab Uang masuk | Hapus dari Penjualan |
| T1 | Status "Lunas" diulang di setiap baris dan judul hari | Tulis status hanya jika bukan Lunas |

### P3, detail

- U2: baris sumber yang bernilai Rp0 tidak perlu tampil (atau tampil redup, bukan 0%).
- U3: catatan kaki "hanya QRIS berhasil" muncul 2×; tampilkan sekali saja di bawah halaman.
- P3: nama kasir menabrak nominal; nama outlet dipindah ke keterangan.
- T2/T3: keterangan "#T…" terpotong, format tanggal berbeda dari tab lain, dan chip Filter terpotong di tepi.

## Kasus tepi

- POS belum aktif: Arah A dan B hanya menampilkan tab pertama, jadi segmen sebaiknya disembunyikan. Pada Arah C, metrik Penjualan dan Order tidak ditampilkan.
- Periode 1 hari: grafik harian disembunyikan; Arah C menggantinya dengan grafik jam ramai.
- Pembanding tidak tersedia (di luar batas 6 bulan): baris naik/turun diganti teks "Belum ada pembanding".
- Kosong: sorotan diganti satu kalimat kosong dengan tautan ke QRIS.

## Tiga arah

| | A · Rapi dan konsisten | B · Ringkasan bercerita | C · Satu metrik, grafik di depan |
|---|---|---|---|
| Struktur | 3 tab tetap | Ringkasan · Penjualan · Transaksi | Tanpa segmen; 3 angka = pemilih metrik |
| Pembeda | Hanya merapikan; perubahan kode paling kecil | 4 sorotan yang bisa diketuk, minggu ini vs minggu lalu, sumber bertumpuk | Grafik besar dengan tooltip, rincian mengikuti metrik |
| Risiko | Kurang "menarik" | Sorotan butuh aturan teks per kasus | Paling jauh dari app sekarang; butuh total per hari dari backend untuk Penjualan/Order |
| Usaha | Rendah | Sedang | Tinggi |

Rekomendasi: **B**. Arah ini memberi alasan pemilik membuka halaman (sorotan dan aksi), tetapi tab dan polanya tetap sama dengan Part 5/6.

Keputusan (22 Des 2026): **Arah B** dengan revisi berikut (artboard `ArahB2` untuk ponsel, `ArahBiPad` untuk iPad landscape).

- Urutan tab Ringkasan: kartu, lalu grafik, lalu Sorotan, lalu Sumber. Grafik sekarang di atas Sorotan.
- Grafik:
  - Tanpa outline dan tanpa batang berwarna gelap; semua batang tosca `#3DD5D0`.
  - Batang yang dipilih diberi latar abu tipis `#F1F6F5`, dengan nilainya tertulis di atas batang. Ketuk batang untuk memilih.
  - Pilihan tampilan **Per hari / Per jam**. Tampilan per jam menggantikan bagian Jam ramai. Toggle ini sengaja dibedakan dari segmen tab: jalur abu `#F1F6F5`, pilihan berupa pil putih bergaris `#CFDCDA` (bukan lime).
  - Sakelar **Bandingkan dengan periode sebelumnya**. Saat aktif, batang periode lalu berwarna abu `#A3B1AF` dan muncul legenda serta baris "vs … ▲%".
- Chip Periode dan Outlet hanya bergaris (border `#CFDCDA`, latar putih, ikon tosca), tanpa isi lime. Di iPad ada awalan "Periode:" dan "Outlet:"; di ponsel awalan dihilangkan supaya kedua chip muat dalam satu baris.
- iPad landscape (1180 px): dua kolom.
  - Ringkasan: kiri kartu lebar (4 angka) dan grafik besar; kanan Sorotan dan Sumber.
  - Penjualan: kiri kartu, Tunai per kasir, dan Per outlet; kanan Perlu perhatian dan Produk terlaris.
  - Transaksi: kiri daftar, kanan detail order.


## Implementasi (23 Des 2026)

- `src/components/reports/`:
  - `summary-tab.tsx`: Ringkasan.
  - `trend-chart.tsx`: grafik Per hari/Per jam dengan pembanding.
  - `insights.tsx`: Sorotan, Perlu perhatian, dan Sumber bertumpuk.
  - `reports-screen.tsx`: tab, chip bergaris, dan deteksi lebar layar ≥ 900 pt.
- `src/components/pos/sales/`:
  - `controls.tsx`: `OutlineChip` dan `OutletChip outline`. Settlement tetap memakai chip lime.
  - `sales-summary.tsx`: Perlu perhatian di atas, baris "QRIS di luar kasir" dihapus, nama outlet dipindah ke keterangan, dua kolom di iPad.
  - `sales-orders.tsx`: status hanya ditulis bila bukan Lunas, nomor order dihapus, tanggal memakai format pendek.
- Dihapus: `hero-card.tsx`, `daily-chart.tsx`, `breakdown.tsx`, `low-stock-card.tsx`, serta token `chartSoft`, `statOnDark`, `warningInk`. Pilihan di sheet periode dan sheet rekap memakai lime.
- Tab Transaksi di iPad: daftar di kiri, detail order di kanan (`pos/sales/order-panel.tsx`). Panel hanya untuk dibaca. Order pertama terpilih otomatis, mengetuk baris mengganti isi panel, dan "Buka detail" membuka layar detail penuh untuk QR, cetak ulang, bagikan struk, dan refund. Panel dimuat ulang setelah kembali dari layar detail. Di ponsel, mengetuk baris tetap langsung membuka layar detail.
