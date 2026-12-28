# Handoff — Checkout keranjang dengan QRIS CPM (PRD v2.6, POS-19)

> **Sudah diimplementasikan di mobile** (28 Desember 2026, `src/hooks/use-cpm-checkout.ts` dan `src/components/pos/cart-scan.tsx`); checklist uji penerimaan di bawah belum dijalankan di HP. Backend sudah di-merge ke `main` (PR #31, 23 Des 2026), M13 di rencana backend.
> Salinan PRD dan ekspor Apidog di repo ini belum memuat v2.6; sinkronkan saat mengerjakan.

## Ringkasan perubahan produk

- Di **Ringkasan Pesanan**, kasir bisa memilih "Pindai QR pelanggan" selain "Tunai" dan "QRIS". Stok terpotong dan penjualan masuk laporan POS.
- Alur `/qris-cpm` (nominal bebas) tetap ada untuk tagihan tanpa produk. Alur ini sebelumnya selalu ditolak 422 karena backend belum mengenal
  `requestId` dan belum mengirim `cpmMax`. Keduanya kini didukung, jadi **uji ulang alur lama ini juga**.

## Kontrak

Sumber kebenaran: `be-api-express/docs/openapi.yaml` (operasi `checkoutCpm`) dan PRD v2.6 (POS-19, QR-16, POS-05).

**`POST /api/v1/pos/orders/checkout/cpm`**: OWNER dan CASHIER.

```json
{
  "items": [{ "productId": "uuid", "quantity": 2 }],
  "discount": { "type": "NOMINAL", "value": 5000 },
  "orderNote": "meja 4",
  "outletId": "uuid",
  "qrContent": "<teks hasil pindai, 1–512 karakter>",
  "requestId": "<UUID baru per percobaan>"
}
```

- Body sama dengan `/checkout/qris`, ditambah `qrContent` (wajib) dan `requestId`. Field yang tidak dikenal ditolak 422.
- `requestId` opsional di kontrak, tetapi **klien wajib mengirimnya**. Nilainya menjadi `paymentId`.
- Tidak ada field nominal; server menghitungnya dari keranjang. CASHIER tidak perlu mengirim `outletId`.
- Bila order tercatat, respons selalu **201** dengan objek `Order`, **termasuk saat pembayaran ditolak**. Baca statusnya:

| `status` | `payment.status` | Arti | Yang dilakukan klien |
|---|---|---|---|
| `PAID` | `SUCCESS` | Lunas | Kosongkan keranjang, tampilkan sukses dan struk |
| `CANCELLED` | `FAILED` | Ditolak, stok sudah kembali | **Pertahankan keranjang**, tampilkan "Pembayaran ditolak", tawarkan pindai ulang atau metode lain |
| `PENDING` | `PENDING` | Belum pasti, pelanggan **mungkin sudah terdebit** | Kosongkan keranjang, buka layar status, poll `GET /pos/orders/{id}` |

Perubahan lain, semuanya aditif:

| Endpoint | Perubahan |
|---|---|
| `Order.payment.qrMode` | `MPM`, `CPM`, atau `null` (tunai). Untuk CPM, `qrString` dan `validityPeriod` selalu `null` |
| `GET /reference/nominal-limits` | Field baru `cpmMax` (bawaan Rp5.000.000) |
| `POST /qris/cpm` (nominal bebas) | Menerima `requestId` dengan aturan yang sama |
| `POST /pos/orders/{id}/cancel` dan `/payments/{id}/cancel` | CPM PENDING kini **409 `INVALID_STATUS_TRANSITION`** |

`GET /pos/orders` (daftar) **tidak** membawa `qrMode`, jadi teks di daftar order menunggu harus netral, jangan "Buka QR".

## Aturan agar pelanggan tidak terdebit dua kali

1. **Satu `requestId` per percobaan bayar.** Buat sebelum request dikirim. Server mengembalikan order pertama bila nilai yang sama dikirim lagi, tanpa menagih ulang.
2. **Respons hilang (jaringan putus) atau 5xx berarti belum pasti, bukan gagal.** Jangan tampilkan "coba lagi" dengan `requestId` baru. Panggil `GET /payments/{requestId}`:
   - **200**: order sudah dibuat. Buka order lewat `orderId` di respons; bila `status` `FAILED`, perlakukan sebagai ditolak.
   - **404**: order belum tercatat. Boleh pindai ulang dengan **`requestId` yang sama**.
   - Jaringan masih putus: ulangi pengecekan ini, jangan menagih.
3. **4xx pada percobaan pertama** berarti tidak ada order dan tidak ada tagihan; buang `requestId`. **4xx pada percobaan ulang** belum tentu begitu; pastikan lewat `GET /payments/{requestId}`.
4. **Setelah ditolak (`FAILED`), pakai `requestId` baru.** Nilai lama hanya mengembalikan order yang sudah batal.
5. Pada percobaan ulang, tampilkan item dan total dari **respons server**. Bila percobaan pertama ternyata sampai, order yang kembali memakai keranjang saat itu.
6. `qrContent` adalah kredensial sekali pakai: jangan disimpan, di-cache, atau di-log.
7. Request bisa berlangsung sampai **±40 detik** bila penyedia lambat. Kunci tombol dan navigasi kembali selama proses, dan jangan pasang timeout klien di bawah 60 detik.

## Order CPM PENDING

- **Tidak bisa dibatalkan**, oleh kasir maupun OWNER. Sembunyikan tombol "Batalkan".
- Tidak ada QR dan tidak ada hitung mundur untuk ditampilkan.
- `POST /payments/{id}/inquiry` **tidak mengubah status CPM** (`updated: false`). Untuk "Cek status", cukup muat ulang order.
- Biasanya tuntas sekitar 3 menit: PAID, atau CANCELLED setelah batas 120 detik. Bila penyedia sedang mati, bisa lebih lama dan stoknya ikut tertahan.
- Pesan yang disarankan: "Pembayaran sedang dikonfirmasi. Jangan menagih ulang sampai status berubah."

## Galat

| HTTP | Kode | Kapan | Penanganan |
|---|---|---|---|
| 422 | `INSUFFICIENT_STOCK` | Stok outlet kurang | Validasi ulang keranjang; pelanggan belum ditagih |
| 422 | `VALIDATION_ERROR` (`details[].field = amount`) | Total di luar batas atau di atas `cpmMax` | Cegah lebih awal dengan menonaktifkan tombol |
| 409 | `PRODUCT_INACTIVE` | Produk dinonaktifkan | Validasi ulang keranjang |
| 409 | `OUTLET_INACTIVE` | Outlet nonaktif | Sama seperti checkout QRIS |
| 409 | `CONFLICT` | `requestId` milik transaksi lain | Buat `requestId` baru |
| 409 | `INVALID_STATUS_TRANSITION` | Membatalkan CPM PENDING | Tampilkan pesan server, muat ulang order |
| 403 | `FORBIDDEN` / `MERCHANT_SUSPENDED` | POS nonaktif atau merchant ditangguhkan | Sama seperti checkout QRIS |
| 503 | `SERVICE_UNAVAILABLE` | Penyedia QRIS belum dikonfigurasi di server | Tidak ada order; sarankan metode lain. 5xx tanpa kode ini ikuti aturan nomor 2 |

## Implementasi layar mobile

| Area | File terkait | Perubahan |
|---|---|---|
| Service & tipe | `src/services/orders.ts` | `checkoutCpm(body: Checkout & { qrContent: string; requestId: string })` lewat `withMerchantWrite`. **Wajib lewat `checkoutBody()`** agar `note` per item tidak terkirim (ditolak 422). `Order.payment` tambah `qrMode?: QrMode \| null` |
| Checkout | `src/app/kasir/checkout.tsx` | Tombol "Pindai QR pelanggan", nonaktif bila total < `min`, > `cpmMax`, atau `cpmMax` tidak ada. Alurnya: `revalidate()` → `CpmScan` → konfirmasi nominal → kirim. Panggil `clear()` hanya untuk PAID/PENDING |
| Pemindai | `src/components/payments/cpm-scan.tsx` | Dipakai ulang. Kirim prop `detected` (true setelah QR terbaca) selain `onScan` |
| Pemulihan | `src/services/cpm-attempt.ts` | Simpan percobaan POS di **kunci terpisah**; lihat bagian berikut |
| Detail order | `src/app/kasir/order/[id].tsx` | Untuk `payment.qrMode === "CPM"`: saat PENDING jangan panggil `orders.reopen`, tampilkan pesan menunggu konfirmasi, dan "Cek status" cukup `load()`. Saat CANCELLED dengan `payment.status === "FAILED"`, tampilkan "Pembayaran ditolak" |
| Mode Kasir | `src/app/kasir/index.tsx` | Tombol "Pindai QR pelanggan" di katalog membuka alur nominal bebas yang **tidak memotong stok**. Ganti namanya, misalnya "Pindai QR (nominal bebas)", agar tidak tertukar |
| Mock | `src/mocks/pos.ts`, `src/mocks/payments.ts` | `checkoutCpm` memakai `prepareCheckout` dan QR demo yang ada (`DEMO-CPM-SUCCESS`, `DEMO-CPM-FAILED`). `cancel` menolak CPM PENDING |

Yang sudah benar tanpa perubahan: polling 1,5 detik di detail order, dan tombol "Batalkan" yang tersembunyi karena CPM tidak punya
`validityPeriod`. "Lihat detail pembayaran" sudah diarahkan ke `/qris-cpm/[id]`.

## Pemulihan percobaan (penting)

`cpmAttempt` saat ini menyimpan satu percobaan per pengguna untuk alur nominal bebas. **Jangan memakai slot yang sama untuk POS.** Bila tercampur,
"Lanjutkan percobaan yang sama" akan mengirim `/qris/cpm` untuk sebuah keranjang: pelanggan membayar, tetapi tidak ada order dan stok tidak terpotong.

1. Simpan `requestId` di kunci khusus POS **sebelum** request dikirim. Jangan simpan `qrContent`.
2. Respons 201 dengan status apa pun: hapus percobaan. PAID/PENDING menuju `/kasir/order/[id]`; CANCELLED tetap di checkout dengan keranjang utuh.
3. Jaringan putus atau 5xx, juga saat layar checkout dibuka dan masih ada percobaan tersimpan: panggil `payments.detail(requestId)`.
   - 200: hapus percobaan. Bila `FAILED`, tetap di checkout dengan keranjang utuh; selain itu kosongkan keranjang dan buka `/kasir/order/{orderId}`.
   - 404 dan keranjang masih ada: izinkan pindai ulang dengan `requestId` yang sama. Bila keranjang sudah kosong, hapus percobaan.
4. 4xx pada percobaan pertama: hapus percobaan, lalu tangani seperti galat checkout QRIS yang sudah ada.

Pola `confirm` di `src/app/qris-cpm/index.tsx` sudah menerapkan aturan yang sama untuk nominal bebas dan bisa ditiru.

## Checklist uji penerimaan

- Aplikasi ditutup paksa setelah memindai, lalu dibuka lagi: checkout menemukan order yang sama, tidak menagih ulang.
- Percobaan POS yang belum tuntas tidak muncul di alur `/qris-cpm`, dan sebaliknya.
- Sukses: order PAID, stok turun, order muncul di laporan POS dengan metode QRIS.
- Ditolak: pesan ditolak, **keranjang masih utuh**, stok tidak berubah, pindai ulang memakai `requestId` baru.
- Pending: layar status tanpa QR dan tanpa "Batalkan", lalu berubah sendiri saat tuntas.
- Koneksi diputus setelah memindai, lalu disambung lagi: hanya ada **satu** order dan satu tagihan.
- Tombol proses ditekan dua kali cepat: satu order.
- Total di atas `cpmMax` atau di bawah minimum: tombol pindai nonaktif dengan alasannya. Total Rp0 hanya bisa tunai.
- Kasir: bisa checkout dan memantau order sendiri tanpa mengirim `outletId`.
- Regresi: checkout QRIS biasa (QR tampil, bisa dibatalkan), tunai, dan CPM nominal bebas tetap jalan.

Uji dengan `wondr-qris-simulator`: pilih skenario sukses, pending, atau gagal di layar pembeli. Skenario pending di simulator langsung
lunas pada pengecekan berikutnya, jadi untuk melihat status PENDING matikan simulator tepat sebelum memindai.
Order itu berakhir CANCELLED sekitar 3 menit kemudian, asalkan simulator sudah dinyalakan lagi.

Otomatis: `src/__tests__/services-orders.test.ts` (body tanpa `note` per item, `requestId` terkirim) dan `src/__tests__/services-real-adapters.test.ts`.

## Batasan

- **Paket produk (M12) belum ada di `main` backend.** CPM dengan paket di keranjang baru bisa diuji setelah `feat/bundle-produk` digabung dan disesuaikan.
