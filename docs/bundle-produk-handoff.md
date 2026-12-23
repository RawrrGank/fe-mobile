# Handoff — Paket produk / bundle (PRD v2.5)

> Status 22 Desember 2026: **backend selesai, mobile belum.** Backend M12 sudah diimplementasikan dan diuji di branch `be-wondr-merchant`
> `feat/bundle-produk`, tetapi **belum di-merge ke `main` dan belum ada di staging**. Kontrak ada di `be-wondr-merchant/docs/openapi.yaml`.
> [Ekspor Apidog](apidog/README.md) belum memuat perubahan ini sampai kontrak diimpor ulang dan halaman di-scrape ulang.
> Dokumen ini melanjutkan [handoff stok per outlet](stock-per-outlet-handoff.md).
>
> Prasyarat mobile sudah terpenuhi: katalog per outlet (PRD v2.4, PRD-11) termasuk salin katalog
> (`src/components/pos/catalog-copy-sheet.tsx`) sudah ada di `main`.
>
> Branch backend dibuat sebelum fitur **tambah produk ke beberapa outlet** (`outletIds`, backend PR #27), jadi masih perlu di-rebase.
> Perilaku paket + `outletIds` baru diputuskan saat rebase. Untuk saat ini, buat paket dengan `outletId` tunggal.

## Ringkasan perubahan produk

- OWNER bisa membuat **paket**: produk berharga tetap berisi minimal 2 (maksimal 20) produk satuan aktif dari **outlet yang sama**, masing-masing
  dengan jumlah per paket (1–999) (PRD-12). Contoh: "Paket Hemat" = 1 Kopi Susu + 2 Roti Bakar. Paket tidak bisa berisi paket lain.
- Paket **tidak punya stok sendiri** (BC-54). Stoknya dihitung server dari stok komponen di outlet itu:
  `FLOOR(MIN(stok komponen ÷ jumlah per paket))`. Contoh: stok Kopi 10 dan Roti 7 ⇒ stok paket min(10, 3) = **3**. Komponen "tanpa stok"
  diabaikan. Bila semua komponen tanpa stok, paket juga tanpa stok.
- Menjual paket memotong stok komponen di outlet order. Batal, kedaluwarsa, dan refund mengembalikan stok komponen.
- Jenis produk (satuan atau paket) dipilih saat membuat dan **tidak bisa diubah**.
- Komponen paket aktif tidak bisa dinonaktifkan, dan komponen paket mana pun tidak bisa dihapus (BC-55).
- Struk dan detail order menampilkan paket sebagai satu baris dengan rincian komponen di bawahnya (POS-06).
- Laporan penjualan menampilkan penjualan per paket dan rincian per produk, terjual satuan vs lewat paket (POS-08, BC-56).

## Kontrak (backend M12)

Semua perubahan **aditif**: build lama tetap jalan, dengan paket tampil sebagai produk biasa (stok turunan) dan item order paket sebagai satu
baris dengan harga paket.

| Endpoint / skema | Perilaku backend | Catatan untuk mobile |
|---|---|---|
| `Product` | `productType` (`SINGLE`/`BUNDLE`). `components[]` hanya untuk BUNDLE (null untuk SINGLE), urut nama, berisi `productId`, `name`, `sku`, `unit`, `quantity`, `sellPrice`, `costPrice`, `active`, `unlimitedStock`, `stockCurrent` (0 untuk komponen tanpa stok) | Untuk BUNDLE: `stockCurrent` = `stockTotal` = stok turunan; `outletStocks[0].low` selalu false; `unlimitedStock` = true hanya bila semua komponen tanpa stok; `costPrice` = Σ HPP komponen × qty (null bila ada yang kosong); `minStockThreshold` = null |
| `GET /pos/products?productType=` | Filter `SINGLE` / `BUNDLE` | Pemilih komponen memakai `productType=SINGLE&active=true` di outlet paket |
| `POST /pos/products` | `productType: "BUNDLE"` + `components: [{ productId, quantity }]` | Untuk paket: kirim `outletId` tunggal; **jangan** kirim `unlimitedStock`, `initialStock`, `minStockThreshold`, atau `costPrice` (→ 422 di field itu) |
| `PATCH /pos/products/{id}` | `components` mengganti seluruh isi paket. `productType` tidak bisa dikirim (422) | **Perhatian:** form produk (`src/app/(main)/pos/products/form.tsx`) saat ini selalu mengirim `unlimitedStock`. Untuk paket, `unlimitedStock`, `costPrice`, dan `minStockThreshold` ditolak **422 NOT_ALLOWED**, jadi harus dihilangkan dari body PATCH paket |
| `PATCH /pos/products/{id}/status` | Nonaktifkan komponen paket aktif → 409 `PRODUCT_USED_IN_BUNDLE`. Aktifkan paket berkomponen nonaktif → 409 `PRODUCT_INACTIVE` | Pesan server menyebut nama paket/komponen |
| `DELETE /pos/products/{id}` | Komponen paket mana pun (aktif atau nonaktif) → 409 `PRODUCT_USED_IN_BUNDLE`, dicek paling awal. Paket yang belum pernah terjual bisa dihapus (204) dan isinya ikut terhapus. Paket yang pernah terjual → 409 `CONFLICT` | Lihat catatan `ever_sold` |
| `POST /pos/products/{id}/stock` | Paket → 409 `CONFLICT` | Sembunyikan Stok masuk/koreksi untuk paket, termasuk di Stok masuk CASHIER |
| `GET /pos/products/{id}/stock/history` | Paket: daftar kosong | Riwayat komponen: satu baris SALE agregat per produk; bila ada qty dari paket, `note` = "Termasuk via paket: Paket Hemat ×4". RELEASE/REFUND tidak menyebut paket |
| `GET /pos/stock/low` | Paket tidak pernah muncul | Komponennya tetap dipantau |
| `POST /pos/cart/validate` | `lines[].productType`; `available` paket = stok turunan (999999999 bila tanpa stok); paket nonaktif atau berkomponen nonaktif → `reason: PRODUCT_INACTIVE` | Dihitung per baris; jumlah gabungan paket + satuan baru diperiksa saat checkout |
| Checkout tunai/QRIS | Body tidak berubah (`items[].productId` boleh id paket) | 422 `INSUFFICIENT_STOCK`, mis. `Stok produk "Roti" tidak mencukupi (dipakai paket "Paket Hemat")`; 409 `PRODUCT_INACTIVE` bila komponen nonaktif; 409 `CONFLICT` bila isi paket berubah di tengah checkout |
| `Order.items[]` (checkout, detail, `/receipt`) | Level atas hanya SINGLE dan BUNDLE (`productType`). BUNDLE: `costPrice` null, `components[]` urut nama (`productId`, `name`, `sellPrice` satuan, `costPrice`, `quantity` = qty paket × qty komponen, `unit`, `total` = alokasi). SINGLE: `components` null | Σ `components[].total` = `total` paket |
| `POST /pos/catalog/copy` | `productsCopied` = produk **satuan**; `bundlesCopied`; `bundlesSkipped` | `catalog-copy-sheet.tsx` sekarang hanya menampilkan `productsCopied` dan `categoriesCopied` |
| `GET /pos/reports/sales` | `bundleSales[]` (`productId`, `name`, `outlet`, `quantity`, `total`), `productBreakdown[]` (`productId`, `name`, `outlet`, `quantity`, `singleQuantity`, `bundleQuantity`, `total`, `cost`), `topProducts[].bundleQuantity` | Paket tidak masuk `topProducts`/`productBreakdown`; Σ `productBreakdown.total` = `grossSales` (sebelum diskon); `grossProfit` memakai HPP komponen |
| `GET /analytics/revenue/export` | Rekap PDF/CSV menambah bagian "Penjualan Paket" dan "Rincian Produk" per outlet bila ada datanya | Tanpa perubahan di `recap-sheet.tsx` |

**`ever_sold`.** Backend kini menandai semua produk di sebuah order (produk satuan, paket, dan komponennya) sebagai pernah terjual saat
checkout, termasuk order QRIS yang kemudian batal atau kedaluwarsa. Produk seperti itu tidak bisa dihapus, hanya dinonaktifkan. Ini juga
berlaku untuk produk biasa.

## Rencana layar mobile

| Area | File terkait | Perubahan |
|---|---|---|
| Service & tipe | `src/services/pos.ts`, `src/services/orders.ts`, `src/services/reports.ts`, `src/types.ts` | `productType`, `components` di produk & item order; filter `productType`; `CatalogCopyResult` + `bundlesCopied`/`bundlesSkipped`; field laporan baru |
| Mock | `src/mocks/pos.ts` | Satu paket contoh per outlet; stok turunan; checkout memotong stok komponen; batal/refund mengembalikan; salin katalog membawa paket; laporan paket |
| Daftar produk | `src/app/(main)/pos/products/index.tsx`, `src/components/pos/stock-badge.tsx` | Label "Paket", filter jenis; badge stok paket = stok turunan tanpa status menipis |
| Detail produk | `src/app/(main)/pos/products/[id].tsx` | Paket: daftar komponen (jumlah, stok, status) dan komponen pembatas stok; tanpa aksi stok masuk/koreksi dan tanpa riwayat stok |
| Form produk | `src/app/(main)/pos/products/form.tsx` | Pilih jenis hanya saat tambah. Paket: pemilih komponen (produk satuan aktif di outlet yang sama, jumlah, 2–20), ringkasan harga satuan vs harga paket, HPP otomatis baca saja; sembunyikan stok awal, tanpa stok, batas minimum, harga modal. PATCH paket tanpa field stok/HPP. Galat `components.<i>.productId` di baris komponen |
| Menu POS | `src/components/pos/pos-home.tsx` | "Perlu perhatian" tetap dari stok menipis komponen (paket tidak muncul) |
| Mode Kasir | `src/app/kasir/index.tsx`, `src/components/pos/cart-lines.tsx`, `src/store/cart-store.ts` | Kartu paket bertanda "Paket"; stok habis abu-abu (POS-01); batas jumlah dari `stockCurrent` paket. Saat 422/409, validasi ulang keranjang dan tampilkan pesan server |
| Stok masuk kasir | `src/app/kasir/stock.tsx`, `src/components/pos/cashier-stock.tsx` | Paket tidak muncul di pemilih produk stok masuk |
| Struk & detail order | `src/components/pos/receipt.tsx`, `src/app/kasir/order/[id].tsx`, `src/app/(main)/transactions/[id].tsx` | Paket satu baris (nama, qty, harga, total), komponen di bawahnya dengan indentasi tanpa harga |
| Salin katalog | `src/components/pos/catalog-copy-sheet.tsx` | Pesan sukses menyebut jumlah paket yang disalin dan dilewati |
| Laporan | `src/components/reports/reports-screen.tsx` (tab Penjualan), `src/components/pos/sales/sales-summary.tsx` | Bagian **Penjualan Paket** dan **Rincian Produk** (satuan vs via paket); produk terlaris "termasuk N via paket" |

## Galat

| Kode | Kapan | Penanganan |
|---|---|---|
| `422 VALIDATION_ERROR` (`components.<i>.productId`) | Komponen beda outlet atau tidak ada, nonaktif, berupa paket, atau dipilih dua kali | Pesan di baris komponen |
| `422 VALIDATION_ERROR` (`components`) | Isi paket kosong, kurang dari 2 atau lebih dari 20, atau dikirim untuk produk satuan | Pesan di bagian isi paket |
| `422 VALIDATION_ERROR` (field stok/HPP, `productType`) | `unlimitedStock`, `initialStock`, `minStockThreshold`, atau `costPrice` dikirim untuk paket; `productType` dikirim di PATCH | Jangan kirim field tersebut untuk paket |
| `409 PRODUCT_USED_IN_BUNDLE` | Hapus produk yang dipakai paket mana pun, atau nonaktifkan komponen paket aktif | Arahkan OWNER mengubah atau menonaktifkan paketnya dulu |
| `409 PRODUCT_INACTIVE` | Aktifkan paket berkomponen nonaktif; checkout paket berkomponen nonaktif | Arahkan OWNER mengaktifkan komponen atau mengubah isi paket |
| `409 CONFLICT` | Stok masuk/koreksi paket; isi paket berubah di tengah checkout; hapus paket yang pernah terjual | Aksi stok disembunyikan; checkout memvalidasi ulang keranjang; hapus → tawarkan nonaktifkan |
| `422 INSUFFICIENT_STOCK` | Stok komponen kurang saat checkout | Pesan server menyebut komponen dan paketnya; perbarui keranjang |

## Checklist uji penerimaan

Skenario ini sudah lolos di uji integrasi backend (`tests/integration/pos-bundle.test.js`); mobile perlu mengujinya ulang lewat layar.

- Stok paket di daftar, detail, dan grid Kasir sama dengan `FLOOR(MIN(stok komponen ÷ qty))`.
- Jual paket memotong stok komponen hanya di outlet order; batal QRIS, kedaluwarsa, dan refund mengembalikannya.
- Paket + produk satuan yang sama melebihi stok ⇒ checkout ditolak dengan nama komponen.
- Paket tidak muncul di stok menipis, Stok masuk kasir, maupun aksi koreksi.
- Struk menampilkan paket satu baris dengan komponen di bawahnya; total tidak berubah.
- Nonaktifkan komponen paket aktif dan hapus komponen paket ditolak dengan pesan yang jelas.
- Ubah isi atau harga paket (tanpa field stok/HPP): order lama tetap menampilkan isi dan harga lama.
- Salin katalog membawa paket dengan komponen yang menunjuk salinan; jumlah paket disalin/dilewati tampil.
- Laporan: "satuan + via paket" = total terjual; Penjualan Paket tampil per outlet.
