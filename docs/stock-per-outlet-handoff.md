# Handoff — Stok per outlet (PRD v2.3)

> Ditulis 21 Des 2026. **Status: backend M10 selesai di branch `feat/stock-per-outlet` (`be-wondr-merchant`) dan belum dirilis;
> implementasi mobile (M11) belum dikerjakan.** Kontrak ada di `../be-wondr-merchant/docs/openapi.yaml` dan itulah sumber
> kebenaran (skema `Product`, `ProductOutletStock`, `StockAdjustRequest`, `StockHistoryItem`, `LowStockItem`, parameter
> `StockOutletParam`). Pekerjaan mobile: milestone **M11** di [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md). Dokumen ini
> melanjutkan [handoff multi-outlet](multi-outlet-handoff.md).

## Ringkasan perubahan produk

- Kategori, produk, harga, status aktif produk, dan batas stok minimum tetap **satu katalog per merchant**.
- **Jumlah stok dicatat per outlet** (BC-51 direvisi, PRD-10). Penjualan, reservasi QRIS, pembatalan, kedaluwarsa, dan refund
  hanya mengubah stok outlet tempat order dibuat (BC-23, POS-03 sampai POS-05, POS-10).
- Stok lama dipindahkan ke **outlet utama**. Outlet lain dan outlet baru mulai dari 0. Outlet nonaktif tetap menyimpan stok dan
  masih bisa dikoreksi OWNER.
- **Tidak ada transfer stok antaroutlet.** Pemindahan barang dicatat manual: koreksi minus di outlet asal lalu stok masuk di
  outlet tujuan.
- **Kasir boleh mencatat stok masuk (IN)** di outletnya (POS-18) dan melihat stok, riwayat, serta stok menipis outletnya. Kasir
  tidak boleh koreksi stok, mengubah batas minimum, atau melihat stok outlet lain (BC-28).
- Notifikasi `LOW_STOCK` kini menyebut nama outlet (PRD-06).

## Kontrak (backend M10)

| Endpoint | Perubahan | Catatan untuk mobile |
|---|---|---|
| `GET /pos/products?outletId=` | `stockCurrent` = stok outlet acuan; field baru `stockOutletId`; OWNER juga mendapat `stockTotal`. `outletId` kosong = outlet utama; CASHIER selalu outlet token (parameter diabaikan) | **Breaking**: arti `stockCurrent` berubah dari total merchant ke stok satu outlet |
| `GET /pos/products/{id}?outletId=` | Sama, ditambah `outletStocks[]` untuk OWNER: `{ outlet: {id, code, name, status}, stockCurrent, low }`, outlet utama dulu | Untuk rincian stok per outlet di detail produk |
| `POST /pos/products` | Body opsional `outletId` = outlet tujuan `initialStock` (default outlet utama) | |
| `POST /pos/products/{id}/stock` | Body opsional `outletId`. OWNER: IN/ADJUSTMENT di outlet mana pun. CASHIER: hanya IN, outlet dari token; ADJUSTMENT → **403 FORBIDDEN** | Respons = produk dengan `stockCurrent` outlet tersebut |
| `GET /pos/products/{id}/stock/history?outletId=` | Kosong = semua outlet. Item membawa `outlet` (`{id, code, name}`, null untuk data lama). CASHIER hanya outletnya | `stockBefore/After` adalah stok outlet itu |
| `GET /pos/stock/low?outletId=` | Satu baris per produk per outlet, membawa `outlet`. Kosong = semua outlet aktif. CASHIER hanya outletnya | Produk yang sama bisa muncul beberapa kali |
| `POST /pos/cart/validate`, checkout tunai/QRIS | `available` dan `INSUFFICIENT_STOCK` dihitung dari stok outlet transaksi | Respons tidak berubah |
| `outletId` milik merchant lain | **404 OUTLET_NOT_FOUND** | |

## Perubahan layar mobile (rencana, belum dikerjakan)

| Area | File terkait | Perubahan |
|---|---|---|
| Service & tipe | `src/services/pos.ts` (`changeStock`, `stockHistory`, `lowStock`, daftar/detail produk), tipe `Product`/`StockMove`/`LowStock` | Parameter `outletId` di daftar, detail, riwayat, stok menipis, dan perubahan stok; field `stockOutletId`, `stockTotal`, `outletStocks`, `outlet` |
| Mock | `src/mocks/pos.ts` (`stockCurrent`, `available`, `moveStock`, `lowStock`) | Simpan stok per outlet (dua outlet mock dari handoff multi-outlet); reservasi, release, dan refund per outlet |
| Menu POS | `src/app/(main)/pos/index.tsx` (badge "menipis") | Hitung dari stok menipis outlet terpilih, atau semua outlet aktif bila "Semua outlet" |
| Daftar produk | `src/app/(main)/pos/products/index.tsx`, `src/components/pos/stock-badge.tsx` | Pemilih outlet (memakai pilihan outlet Zustand dari M10; bawaan outlet utama karena stok tidak punya "Semua outlet"). Ringkasan stok menipis menampilkan nama outlet |
| Detail produk | `src/app/(main)/pos/products/[id].tsx` | Stok outlet terpilih, `stockTotal`, daftar `outletStocks` dengan tanda menipis dan label outlet nonaktif. Form stok masuk/koreksi mengirim `outletId`. Riwayat stok menampilkan outlet dan filter outlet |
| Form produk | `src/app/(main)/pos/products/form.tsx` (`initialStock`) | Pilihan outlet stok awal bila merchant punya lebih dari satu outlet |
| Mode Kasir | `src/app/kasir/index.tsx` (`item.stockCurrent`) | OWNER memuat produk dengan `outletId` outlet Kasir agar grid sesuai outlet (POS-01). CASHIER otomatis memakai outlet token |
| Stok masuk kasir | `src/app/kasir/*` (layar baru) | Aksi "Stok masuk" untuk CASHIER (POS-18): pilih produk, jumlah > 0, catatan opsional; lihat riwayat dan stok menipis outletnya. Tanpa opsi koreksi |
| Keranjang | `src/store/cart-store.ts` | Tidak berubah; `available` dari server sudah per outlet |

## Galat

| Kode | Kapan | Penanganan |
|---|---|---|
| `403 FORBIDDEN` | CASHIER mengirim ADJUSTMENT | Sembunyikan opsi koreksi untuk CASHIER; tampilkan pesan server bila tetap terjadi |
| `404 OUTLET_NOT_FOUND` | `outletId` bukan milik merchant | Reset pilihan outlet ke outlet utama |
| `409 INSUFFICIENT_STOCK` | Koreksi membuat stok outlet negatif | Tampilkan pesan; batasi input ke stok outlet |
| `422 INSUFFICIENT_STOCK` | Checkout melebihi stok outlet | Sama seperti sebelumnya (validasi ulang keranjang) |

## Checklist uji (saat dikerjakan)

- Ganti outlet mengubah angka stok di daftar dan detail produk; `stockTotal` = jumlah `outletStocks`.
- Stok masuk/koreksi di outlet B tidak mengubah outlet A; riwayat menampilkan outlet yang benar.
- Kasir hanya melihat stok outletnya, bisa stok masuk, dan tidak melihat opsi koreksi.
- Checkout di outlet tanpa stok ditolak walau outlet lain masih punya stok; pembatalan QRIS dan refund mengembalikan stok ke outlet order.
- Produk tanpa stok menampilkan 0 di semua outlet.
- Data riwayat lama dengan `outlet: null` tampil "-".
