# Evaluasi hierarki konten — Beranda › tab Settlement

Sudut pandang product designer. Pertanyaan utama pemilik warung di tab ini: **"Uang saya sudah cair berapa, dan kapan cair lagi?"**

## Perubahan yang diterapkan (21 Des 2026)

| # | Perubahan | Berkas |
|---|---|---|
| 1 | Urutan: kartu "Total settlement terakhir" → dana menunggu + stepper 5 jam → riwayat | `src/app/(main)/home.tsx` |
| 2 | Antar-section diberi jarak 10 px + garis pemisah di atas Riwayat (padding 20 px) | `home.tsx` (`section`, `sectionDivided`) |
| 3 | Teks "Settlement berikutnya · 17.00 WIB" dihapus (duplikat stepper); ikon (i) pindah ke kanan nominal | `home.tsx` |
| 4 | Label "berikutnya" di bawah 17:00 dihapus di Beranda (prop `showNextLabel`, default tetap tampil di bottom sheet) | `schedule-stepper.tsx` |
| 5 | Baris "Lihat Semua Settlement" di dalam kartu dihapus | `home.tsx` |
| 6 | Heading per tanggal diganti satu "Riwayat Settlement"; tanggal pindah ke baris kartu (`17 Des 2026 · Transaksi 17.00–20.00`) | `settlement-list.tsx` (ganti nama dari `settlement-groups.tsx`) |
| 7 | CTA "Lihat Semua ›" di kanan heading Riwayat | `home.tsx` |

## Evaluasi hierarki

### Sebelum
- **Dua nominal setara bobot.** "Rp0" (dana menunggu) dan "Rp55.000" (total terakhir) sama-sama 26 px extrabold. Yang kosong justru tampil paling atas.
- **Informasi ganda.** "Berikutnya 17:00" muncul dua kali; "Lihat Semua Settlement" dua jalur; tanggal di kartu, di heading grup, dan di judul baris.
- **Heading dan baris sulit dibedakan.** "Settlement hari ini" (h2) tepat di atas "Settlement 14.00 WIB" — kata "Settlement" tampil 5× dalam satu layar tanpa pembeda level.
- **Tidak ada jeda antar-section**, semuanya terbaca satu aliran.

### Sesudah
| Level | Konten | Peran |
|---|---|---|
| L1 | Kartu Total settlement terakhir (tinted, nominal besar) | Menjawab "sudah cair berapa" |
| L2 | Dana menunggu + stepper | Menjawab "kapan lagi"; status ke depan |
| L3 | Riwayat Settlement + Lihat Semua | Telusur / audit |

Alur sekarang masa lalu terdekat → masa depan → arsip. Satu heading h2 saja di layar, jadi jelas mana judul section dan mana item.

## Risiko dan saran lanjutan (belum dikerjakan)

1. **Nominal L2 masih 26 px, sama dengan L1.** Saran: turunkan ke ±20 px, atau muted saat Rp0, supaya L1 jelas menang.
2. **Penanda "berikutnya" kini hanya cincin tebal + teks tebal.** Kontras beda tipis dengan 20:00. Saran: cincin tosca tebal + halo tipis. Cek di perangkat. (Label aksesibilitas tetap menyebut "berikutnya".)
3. **Kegagalan bisa terkubur.** Riwayat urut waktu; baris "Gagal" merah bisa turun di bawah. Layar `/settlements` menaruh gagal di atas. Saran: `Notice` ringan di atas kartu bila ada gagal dalam 7 hari.
4. **Inkonsistensi CTA.** "Lihat Semua ›" (Settlement) vs "Lihat semua" tanpa chevron (Transaksi terakhir). Saran: samakan, termasuk kapitalisasi.
5. **Blok L2 tanpa label.** Cukup jelas karena "Tidak ada dana yang menunggu." Bila tester bingung saat nominal > 0, tambah caption pendek "Menunggu dicairkan".

## Verifikasi
`npx tsc --noEmit` dan `npx expo lint` bersih. Belum dicek visual di perangkat/emulator.
