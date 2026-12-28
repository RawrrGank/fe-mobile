# Handoff: batas diskon per kasir

Batas bawaan diskon kasir adalah 100% dari subtotal, sama dengan yang sudah diperiksa backend. Handoff ini hanya diperlukan bila pemilik ingin menetapkan batas lebih rendah per kasir; **batas seperti itu baru benar-benar berlaku setelah backend memeriksanya.** Laporan diskon per kasir juga menunggu data dari backend.

## Perilaku aplikasi sekarang

- Kasir dibatasi 100% dari subtotal (`DEFAULT_CASHIER_DISCOUNT_PERCENT` di [discount.ts](../src/lib/discount.ts)), untuk diskon rupiah maupun persen.
- Pemilik tidak dibatasi. Tidak ada alur persetujuan jarak jauh; diskon yang lebih besar dibuat oleh pemilik.
- Tombol **Ubah batas diskon** di Detail Kasir tampil di demo, atau di mode real bila `EXPO_PUBLIC_POS_DISCOUNT_LIMITS_ENABLED=true`.
- Bagian **Diskon per kasir** di tab Penjualan tampil hanya bila `discountTotal` ada di respons.

## Kebutuhan backend

| Endpoint | Perubahan |
| --- | --- |
| `GET /pos/cashiers`, `GET /pos/cashiers/{id}` | Tambah `maxDiscountPercent` (integer 0–100, nullable; null = batas bawaan) |
| `PATCH /pos/cashiers/{id}` | Terima `maxDiscountPercent`, khusus OWNER. Di luar 0–100 → 422 pada field itu. Catat pengubah, nilai lama, dan nilai baru di audit log |
| `POST /auth/cashier/login`, `GET /auth/me` | Sertakan `maxDiscountPercent` untuk CASHIER |
| `POST /pos/orders/checkout/cash`, `/checkout/qris`, `/checkout/cpm` | Untuk CASHIER, tolak diskon di atas batas: 422, field `discount`, code `DISCOUNT_LIMIT_EXCEEDED`. Rupiah: maksimal `floor(grossTotal × batas / 100)`. Persen: `value` maksimal sebesar batas. Baca batas dari database, bukan dari token |
| `GET /pos/reports/cashiers` | Tambah `discountTotal` (rupiah) dan `discountCount` (jumlah transaksi berdiskon) per baris, dengan cakupan order yang sama seperti `transactionCount` |

Pindai QR dari checkout di aplikasi memakai `/checkout/cpm` yang membawa pesanan dan diskon ([handoff CPM checkout](cpm-checkout-handoff.md)), jadi batasnya bisa diperiksa server seperti dua checkout lainnya.

## Letak perubahan di `be-api-express`

Diperiksa pada `main` `ac5c37f` (27 Des 2026); batas diskon belum ada di branch mana pun.

- `src/modules/pos/pos.service.js`, `buildOrder`: periksa batas setelah `discountAmt` dihitung. Ketiga checkout memakai fungsi ini. Teruskan peran pengguna, karena sekarang hanya `userId` yang dikirim.
- `src/modules/pos/pos.schema.js`, `cashierUpdateBody`: tambah `maxDiscountPercent`. Skemanya `strictObject`, jadi sekarang field itu ditolak 422.
- `src/modules/pos/pos.repository.js`, `getCashierReport`: tambah `SUM(o.discount)` dan hitungan order dengan `o.discount > 0`.
- `src/modules/auth/auth.mapper.js`, `toUserProfile`: tambah `maxDiscountPercent` untuk CASHIER, serta mapper kasir di modul POS.
- Migrasi baru untuk kolomnya, `docs/openapi`, dan kode `DISCOUNT_LIMIT_EXCEEDED` di `FieldErrorCode`.

## Aturan

1. Batas efektif = `maxDiscountPercent` milik kasir, atau **100** jika null. Backend dan aplikasi harus memakai angka bawaan yang sama.
2. Batas `0` berarti kasir tidak boleh memberi diskon. `100` berarti boleh sampai gratis.
3. Hitung dari `grossTotal` versi server (harga terbaru), bukan angka dari aplikasi.
4. Batas hanya berlaku untuk CASHIER. Checkout oleh OWNER tidak berubah.
5. Perubahan batas berlaku pada checkout berikutnya, tanpa kasir harus login ulang. Order yang sudah dibuat tidak diperiksa ulang.
6. Penolakan terjadi sebelum order dibuat dan sebelum stok dikurangi atau direservasi.

Migrasi: satu kolom nullable di tabel kasir, tanpa backfill. Field respons bersifat tambahan, jadi aplikasi versi lama tetap jalan. Aplikasi lama yang mengirim diskon di atas batas akan menampilkan pesan dari `error.message`.

## Contoh

Pemilik mengubah batas:

```http
PATCH /api/v1/pos/cashiers/{id}
{ "maxDiscountPercent": 15 }
```

```json
{ "data": { "id": "…", "name": "Andi Pratama", "username": "k7q2.andi", "active": true, "maxDiscountPercent": 15 } }
```

Checkout kasir ditolak (HTTP 422):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Diskon melebihi batas kasir (15%).",
    "details": [
      { "field": "discount", "code": "DISCOUNT_LIMIT_EXCEEDED", "message": "Diskon melebihi batas kasir (15%)." }
    ],
    "requestId": "…"
  }
}
```

`error.code` di atas hanya contoh; pakai kode validasi 422 yang sudah berlaku di backend. Yang dibaca aplikasi adalah `message` dan `details`.

Satu baris laporan `GET /pos/reports/cashiers`:

```json
{ "cashierId": "…", "cashierName": "Andi Pratama", "netSales": 93000, "transactionCount": 3, "cashTotal": 93000, "discountTotal": 7000, "discountCount": 2 }
```

Kirim `0`, bukan null, jika kasir tidak memberi diskon.

## Kasus uji

| Kasus | Hasil |
| --- | --- |
| Kasir tanpa batas khusus, subtotal Rp20.000, diskon 100% atau Rp20.000 | Berhasil |
| Kasir dengan batas 20%, subtotal Rp20.000, diskon 20% atau Rp4.000 | Berhasil |
| Kasir yang sama, diskon 21% atau Rp4.001 | 422 `DISCOUNT_LIMIT_EXCEEDED`, order tidak dibuat, stok tetap |
| Subtotal Rp9.999, batas 20%, diskon Rp1.999 / Rp2.000 | Berhasil / 422 (dibulatkan ke bawah) |
| Batas 0, diskon 1% | 422 |
| Pemilik memberi diskon 100% tunai | Berhasil |
| Batas diturunkan saat kasir masih login | Checkout berikutnya memakai batas baru |
| CASHIER memanggil `PATCH /pos/cashiers/{id}` | 403 |
| `maxDiscountPercent` bernilai -1, 101, atau 12.5 | 422 pada `maxDiscountPercent` |
| Checkout tunai, QRIS, dan CPM | Aturan yang sama |

## Keputusan PM

- Tentukan apakah diskon order yang direfund tetap dihitung di laporan. Laporan kasir backend hanya menghitung order PAID, sedangkan demo tetap menghitungnya.

## Mengaktifkan di aplikasi

Setelah backend siap, tambahkan `EXPO_PUBLIC_POS_DISCOUNT_LIMITS_ENABLED: "true"` di `eas.json`.
