# Implementasi 5 desain detail (22 Des 2026)

Sumber: artifact "Wondr Merchant — 3 Layar Detail × 3 Opsi Desain". Pilihan: Detail Transaksi opsi 2, Detail Transaksi POS opsi 3, Struk POS opsi 1 (tanpa stempel LUNAS), Detail Outlet opsi 2, Detail Settlement opsi 3.

| Layar | Berkas | Isi |
|---|---|---|
| Detail Transaksi (+ POS) | `src/app/(main)/transactions/[id].tsx` | Header tosca muda + ilustrasi warung, status teks polos, linimasa, kotak MDR/dana bersih, kartu Kode referensi (salin). Sumber POS: footer "Bagikan" + "Lihat struk" → `/kasir/order/[id]` |
| Struk POS | `src/components/pos/receipt.tsx`, `src/app/kasir/order/[id].tsx` | Kertas bergerigi, nama outlet sekali, leader titik-titik, barcode; header "Lunas · Tunai", nominal, kembalian; latar layar abu muda |
| Detail Outlet | `src/app/(main)/outlets/[id].tsx` | Tab Ringkasan / Data / Kasir / Riwayat; peta mini, aktivitas terakhir |
| Detail Settlement | `src/app/(main)/settlements/[id].tsx` | Band ilustrasi alur dana, tiket rincian dengan takik, akordeon pembayaran, Bagikan bukti |
| Pendukung | `src/components/detail-illustrations.tsx`, `src/hooks/use-copy.ts`, `Screen` (`background`, `headerBackground`) | |

## Beda dari artboard
- "Cetak ulang" memakai `expo-print` (AirPrint / layanan cetak Android) dari HTML struk. Modul native baru, jadi butuh APK baru (tidak lewat OTA).
- Peta mini adalah ilustrasi, bukan peta sungguhan. QR di kartu referensi dekoratif.
- Ikon produk di struk tidak dipakai (hanya ada di opsi struk 2).
- Settlement gagal: band merah muda, teks "Dana gagal dicairkan", blok "Kenapa gagal?" tetap; tombol Bagikan bukti disembunyikan.
- Transaksi non-sukses (kedaluwarsa dll.): linimasa hanya dua langkah.

## Verifikasi
`npx tsc --noEmit` dan `npx expo lint` bersih. Belum dicek di perangkat/emulator.
