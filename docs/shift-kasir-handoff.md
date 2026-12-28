# Handoff: shift kasir (tutup shift)

Kasir membuka shift dengan modal awal, lalu menutupnya dengan mencocokkan uang di laci. Lengkap di demo. Mode real dikunci `EXPO_PUBLIC_POS_SHIFTS_ENABLED` karena backend belum punya konsep shift. Diperiksa pada `be-api-express` `main` `00fd1fc` (28 Des 2026).

> **Perlu keputusan PM.** PRD menaruh "pengelolaan kas laci per shift" di luar cakupan. Sahkan perubahan cakupan ini sebelum backend mengerjakannya atau flag diaktifkan.

## Perilaku aplikasi

- Dibuka dari Riwayat Kasir dan Profil Mode Kasir. Tanpa flag, kedua pintu masuk dan layarnya tidak tampil.
- Shift tidak wajib. Kasir tetap bisa berjualan tanpa shift, tetapi penjualannya tidak masuk rekap mana pun.
- Selisih wajib diberi penyebab. Shift yang sudah ditutup tidak bisa diubah.
- OWNER melihat shift semua kasir di outlet yang dipilih; CASHIER hanya miliknya.

## Endpoint

| Endpoint | Isi |
| --- | --- |
| `GET /pos/shifts/current?outletId` | Shift terbuka milik pengguna, atau `data: null`. `outletId` hanya dikirim OWNER |
| `POST /pos/shifts` | `{ requestId, outletId?, openingCash }` → `Shift` |
| `POST /pos/shifts/{id}/close` | `{ requestId, countedCash, expectedCash, note? }` → `Shift` |
| `GET /pos/shifts?page&size&status=CLOSED&outletId` | `Shift[]` + `meta`, terbaru lebih dulu |
| `GET /pos/shifts/{id}` | `Shift` |

```json
{
  "id": "uuid", "status": "CLOSED", "outlet": { "id": "uuid", "code": "…", "name": "…" },
  "cashierId": "uuid", "cashierName": "…", "openedAt": "…", "closedAt": "…",
  "openingCash": 200000,
  "cash": { "count": 9, "amount": 412000 }, "qris": { "count": 14, "amount": 655000 },
  "cashRefund": { "count": 0, "amount": 0 },
  "expectedCash": 612000, "pendingCount": 0, "countedCash": 607000, "difference": -5000, "note": "…"
}
```

`cashierId` bernilai null bila shift dibuka OWNER, sama seperti order. `closedAt`, `countedCash`, `difference`, dan `note` bernilai null selama shift terbuka.

## Aturan

1. `requestId` (UUID) unik per merchant. Permintaan ulang mengembalikan hasil yang sama. Aplikasi memakai ulang nilainya saat koneksi putus.
2. Satu shift terbuka per pengguna per outlet; yang kedua dibalas 409 `SHIFT_ALREADY_OPEN`. Jaga dengan unique index, bukan hanya pemeriksaan di service.
3. `cash` dan `qris` menghitung order pengguna itu di outlet itu dengan `completed_at` di dalam rentang shift, berstatus PAID atau REFUNDED. `cashRefund` menghitung order tunai pengguna itu dengan `refunded_at` di dalam rentang.
4. `expectedCash` = `openingCash` + `cash.amount` − `cashRefund.amount`, dihitung server.
5. Saat menutup, kunci baris shift dan hitung ulang. Bila hasilnya berbeda dari `expectedCash` yang dikirim, balas 409 `SHIFT_TOTALS_CHANGED`; aplikasi memuat ulang angkanya. Simpan total sebagai salinan supaya rekap tidak berubah kemudian.
6. `openingCash` dan `countedCash` integer 0–999.999.999. `note` maksimal 200 karakter dan wajib bila ada selisih → 422 pada field `note`.
7. Hanya pembuka shift yang bisa menutupnya. CASHIER yang membuka shift milik orang lain dibalas 404.
8. Shift tetap bisa ditutup saat merchant SUSPENDED.

Aktifkan dengan `EXPO_PUBLIC_POS_SHIFTS_ENABLED: "true"` di `env` profil staging dan production di `eas.json`, serta di environment yang dipakai OTA.

## Keputusan PM

- Refund tunai mengurangi shift kasir yang membuat order, walau OWNER yang menekan refund. Bila shift kasir itu sudah ditutup, refund tidak masuk shift mana pun. Apakah sesuai dengan laci di toko?
- Bila satu laci dipakai beberapa kasir, apakah shift sebaiknya per laci, bukan per kasir?
- Apakah OWNER boleh menutup shift kasir yang lupa ditutup, dan apa yang terjadi saat kasir dipindah outlet atau dinonaktifkan?
- Belum dibuat: kas masuk/keluar di tengah shift (beli es, setor ke bank) dan pengingat menutup shift.
