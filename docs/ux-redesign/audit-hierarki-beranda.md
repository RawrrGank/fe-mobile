# Audit hierarki — Beranda (seluruh layar)

Sudut pandang senior product designer. Audit dari kode `src/app/(main)/home.tsx` (22 Des 2026), belum dicek visual di perangkat. Tab Settlement sudah dibahas di [evaluasi-hierarki-settlement.md](evaluasi-hierarki-settlement.md); dokumen ini menutup **chrome atas** dan **tab Transaksi**, lalu merangkum sisa risiko Settlement.

Pertanyaan pemilik warung saat membuka app: **"Hari ini masuk berapa, dan bagaimana saya menerima bayaran berikutnya?"**

## Peta hierarki saat ini (tab Transaksi)

| Urutan | Elemen | Bobot visual | Peran seharusnya |
|---|---|---|---|
| 1 | Logo + pill outlet | sedang (border, 36 px) | konteks |
| 2 | Sapaan 17 px + lonceng + akun | sedang | utilitas |
| 3 | Segmented Transaksi / Settlement | tinggi (kontrol penuh lebar) | navigasi |
| 4 | Kartu: nominal hari ini 26 px | **tertinggi** | L1 |
| 5 | 3 baris datar dalam kartu | sama rata | aksi + status |
| 6 | Pintasan POS (4 chip) atau promo POS | sedang | aksi sekunder |
| 7 | Grafik "Uang masuk 7 hari" | tinggi (blok besar) | analitik |
| 8 | "Transaksi terakhir" + 5 baris | sedang | audit cepat |
| 9 | FAB QRIS mengambang | tinggi | aksi utama |

## Temuan (urut dampak)

### H1 — Dua pintu "terima bayaran" dengan nama berbeda  `Tinggi`
Baris **"Terima Pembayaran"** (`mode: amount`, ketik nominal) dan FAB **"QRIS"** (`/qris`) sama-sama membuat QR, tapi label, ikon, dan rute beda. Pengguna baru tidak tahu mana yang "benar", dan baris di kartu kalah bobot dari FAB sehingga terbaca duplikat.
**Saran:** FAB = satu-satunya aksi utama. Hapus baris dari kartu, atau ubah jadi pintasan bernama jelas ("QR dengan nominal"). Putuskan lewat tes 5 pengguna.

### H2 — Tiga baris dalam kartu setara bobot  `Tinggi`
"Terima Pembayaran" (aksi), QR menunggu (status mendesak), "Settlement berikutnya" (info) tampil dengan tipografi dan chevron identik. Status yang butuh tindakan (QR menunggu) tidak lebih menonjol daripada info jadwal.
**Saran:** urutan aksi → status mendesak → info. Beri `PendingQrRow` aksen (titik oranye / latar tipis) saat ada. Baris settlement cukup muted.

### H3 — Nama outlet tampil dua kali  `Sedang`
Pill outlet di bar atas dan baris `outletLine` di dalam kartu (baris 126 dan 170). Informasi sama, jarak 150 px.
**Saran:** pertahankan di kartu hanya bila "Semua outlet" (agar jelas cakupan nominal); sembunyikan saat satu outlet. Pill tetap di atas.

### H4 — Utilitas terpecah di dua baris  `Sedang`
Baris 1: logo + outlet. Baris 2: sapaan + lonceng + akun. Dua baris 44 px menghabiskan ±90 px sebelum konten; sapaan 17 px semibold bersaing dengan judul kartu tapi tidak berisi tugas.
**Saran:** satu bar: logo kiri; outlet, lonceng, akun kanan. Sapaan turun jadi caption di dalam kartu atau dihapus. Nominal naik ±40 px di layar kecil.

### H5 — Kalimat di bawah nominal terlalu panjang  `Sedang`
"Ada 12 transaksi berhasil di tanggal 22 Desember 2026" (baris 181) 12 px, sering membungkus dua baris. Angka kunci (12) tenggelam.
**Saran:** "12 transaksi · 22 Des 2026", angka bold.

### H6 — Pintasan POS menyaingi grafik  `Sedang`
Empat chip tinggi 64 px muncul antara kartu dan grafik; "Kasir" dan "Menu POS" tumpang tindih fungsi. Blok ini memutus alur kartu → grafik → daftar.
**Saran:** turunkan jadi satu baris ikon 48 px, atau pindahkan ke bawah daftar. Hapus "Menu POS" (ada di tab/menu POS sendiri).

### H7 — Grafik 7 hari di atas Transaksi terakhir  `Rendah`
Untuk keputusan harian, daftar transaksi terakhir lebih relevan dibanding tren mingguan. Namun grafik sudah punya heading h2 sendiri dengan total di kanan, jadi di layar ada dua h2 berurutan tanpa pemisah (mirip masalah Settlement sebelum diperbaiki).
**Saran:** tukar urutan, atau beri `sectionDivided` seperti tab Settlement.

### H8 — Inkonsistensi CTA  `Rendah`
"Lihat semua" tanpa chevron (baris 231) vs "Lihat Semua ›" (baris 306). Sama-sama h2 + link kanan.
**Saran:** satu komponen `SectionHead` (judul + link) dipakai kedua tab; kapitalisasi "Lihat semua ›".

### H9 — Ukuran ketik beragam tanpa skala  `Rendah`
Ada 12, 13, 14, 16, 17, 26 px yang ditulis inline (`fontSize: 13`, `17`, `14` di grafik). Hierarki lemah bila tiap tempat memilih sendiri.
**Saran:** pakai varian `AppText` saja; tambahkan `title` (17) dan `link` (13 bold) bila perlu.

## Sisa risiko tab Settlement (dari audit sebelumnya, belum dikerjakan)
1. Nominal "dana menunggu" 26 px = L1; turunkan ke ±20 px atau muted saat Rp0.
2. Penanda "berikutnya" di stepper lemah; tambah halo.
3. Gagal terkubur di riwayat; `Notice` bila ada gagal 7 hari terakhir.
4. CTA tidak konsisten (sama dengan H8).
5. Blok L2 tanpa caption saat nominal > 0.

## Prioritas
1. **Sprint ini:** H1, H2, H3, H5, H8 (perubahan kecil, risiko rendah).
2. **Berikutnya:** H4, H6 (menyentuh layout; uji dulu di layar 360 px).
3. **Opsional:** H7, H9.

## Cara memvalidasi
- Tes 5 detik: tunjukkan Beranda 5 detik, tanyakan "tombol mana untuk menerima bayaran?" dan "hari ini masuk berapa?".
- Cek di layar kecil (360 × 640) dan font sistem 130%.
- Pastikan nominal dapat disembunyikan (ikon mata) di semua elemen baru.

## Diterapkan (22 Des 2026)
| Temuan | Perubahan | Berkas |
|---|---|---|
| H2 | Prop `tone` di `FlatRow`: `alert` (latar kuning) untuk QR menunggu, `quiet` (ikon abu, semibold) untuk Settlement berikutnya | `flat-row.tsx`, `pending-qr-row.tsx`, `home.tsx` |
| H3 | Baris nama outlet di kartu hanya tampil saat "Semua outlet" atau outlet nonaktif | `home.tsx` |
| H5 | "**12 transaksi berhasil** · 22 Des 2026" | `home.tsx` |
| H8 | "Lihat semua ›" seragam di kedua tab | `home.tsx` |
| H1 | **Ditunda.** "Terima Pembayaran" juga jadi judul layar tujuan dan label sumber pembayaran; mengganti satu tempat membuat tidak konsisten. Perlu keputusan nama di seluruh app. | — |

Belum dicek visual di perangkat.

## Diterapkan tahap 2 (22 Des 2026)
| Temuan | Perubahan | Berkas |
|---|---|---|
| H4 | ~~Satu bar atas~~ **Dikembalikan ke semula** atas permintaan (dua baris: logo + outlet, lalu sapaan + lonceng + akun) | `home.tsx` |
| H6 | Pintasan POS jadi 3 chip satu baris 48 px (Kasir, Produk, Laporan); "Menu POS" dihapus (masih ada di Akun) | `home.tsx` |
| H7 | Urutan: Transaksi terakhir → Uang masuk 7 hari, grafik diberi garis pemisah | `home.tsx` |
| S1 | Nominal dana menunggu 20 px (muted saat Rp0) | `home.tsx` |
| S2 | Halo `infoBg` di sekitar penanda "berikutnya" pada stepper (berlaku juga di bottom sheet) | `schedule-stepper.tsx` |
| S3 | `Notice` merah bila ada settlement gagal ≤ 7 hari; daftar diambil 20 item agar deteksi tidak terpotong | `home.tsx` |
| S5 | Caption "Menunggu dicairkan" saat nominal > 0 | `home.tsx` |

Sisa: H1 (keputusan nama), H9 (skala tipografi). S4 selesai lewat H8.
`tsc` dan `lint` bersih. Belum dicek visual; cek bar atas di 360 px (nama outlet panjang) dan notice gagal dengan fixture settlement gagal.
