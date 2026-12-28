# Handoff: pencarian transaksi (T5) dan pengaduan

Aplikasi sudah punya pencarian transaksi, layar Bantuan, dan pengaduan. Backend belum mendukung pencarian maupun pengaduan, jadi keduanya dikunci flag. Diperiksa pada `be-api-express` `main` `00fd1fc` (28 Des 2026).

## Perilaku aplikasi sekarang

| Fitur | Demo | API live tanpa flag |
| --- | --- | --- |
| Tanggal bebas sampai 6 bulan | Ya | Ya |
| Cari nominal | Ya | Ya. Aplikasi memeriksa 100 transaksi per permintaan, otomatis sampai 20 halaman, lalu menunggu ketukan |
| Cari ID transaksi lengkap | Lewat pencarian referensi, karena ID demo bukan UUID | Ya, lewat `GET /payments/{id}` |
| Cari nomor referensi | Ya | Tidak. Aplikasi menjelaskan cara lain |
| Salin ringkasan transaksi (BL-03), pertanyaan umum | Ya | Ya |
| Buat, lihat, dan balas pengaduan | Ya | Disembunyikan; layar Bantuan dan settlement gagal menyediakan telepon serta email Merchant Care |

## 1. Pencarian di `GET /payments`

| Parameter | Aturan |
| --- | --- |
| `amount` | Integer 1–10.000.000, sama persis dengan `amount` |
| `reference` | 4–64 karakter, tidak membedakan huruf besar. Cocok sebagian dengan `id`, `reference_no`, atau `partner_reference_no` |

- Keduanya digabung (AND) dengan filter yang sudah ada. `meta.total` menghitung hasil yang cocok.
- **`listPaymentsQuery` sekarang membuang parameter yang tidak dikenal tanpa galat.** Mengaktifkan flag sebelum backend dirilis membuat semua transaksi tampil sebagai hasil pencarian.
- Perubahan ada di `payments.schema.js` (`listPaymentsQuery`), `payments.service.js` (`listPayments`), dan `payments.repository.js` (`listPayments`). Pakai bind variable, dan escape `%` serta `_` pada `LIKE`.
- Indeks `ix_payments_merchant (merchant_id, created_at)` sudah membatasi baris per merchant dan 6 bulan. Ukur dulu sebelum menambah indeks.

Aktifkan: `EXPO_PUBLIC_PAYMENT_SEARCH_ENABLED: "true"`.

## 2. Pengaduan

Semua endpoint khusus OWNER dan disaring `merchant_id`. Pengaduan atau pembayaran merchant lain dibalas 404. Merchant SUSPENDED tetap boleh mengadu.

| Endpoint | Isi |
| --- | --- |
| `GET /support/tickets?page&size&paymentId` | `Ticket[]` + `meta`, terbaru diperbarui lebih dulu |
| `POST /support/tickets` | `{ requestId, category, description, paymentId? }` → 201 `TicketDetail` |
| `GET /support/tickets/{id}` | `TicketDetail` |
| `POST /support/tickets/{id}/messages` | `{ requestId, body }` → `TicketDetail` terbaru |

```json
{
  "id": "uuid", "ticketNumber": "ADU-20261228-0001", "category": "DOUBLE_PAYMENT", "status": "OPEN",
  "description": "…", "createdAt": "…", "updatedAt": "…",
  "payment": { "id": "uuid", "amount": 45000, "referenceNo": "…" },
  "messages": [{ "id": "uuid", "author": "SUPPORT", "body": "…", "createdAt": "…" }]
}
```

`payment` bernilai null bila tidak terkait transaksi. `messages` hanya ada di `TicketDetail`, terlama lebih dulu.

- `category`: `PAYMENT_MISSING`, `AMOUNT_MISMATCH`, `DOUBLE_PAYMENT`, `REFUND`, `SETTLEMENT`, `APP`, `OTHER`
- `status`: `OPEN`, `IN_PROGRESS`, `WAITING_MERCHANT`, `RESOLVED`, `CLOSED`
- `author`: `MERCHANT`, `SUPPORT`

Aturan:

1. `requestId` (UUID) unik per merchant. Permintaan ulang mengembalikan hasil yang sama, tanpa data baru. Aplikasi memakai ulang nilainya saat koneksi putus.
2. `description` 10–1.000 karakter dan `body` 1–1.000 karakter setelah di-trim. Pelanggaran → 422 dengan `details[].field`.
3. Balasan merchant mengubah `WAITING_MERCHANT` atau `RESOLVED` menjadi `IN_PROGRESS`. Balasan ke `CLOSED` → 409.
4. Batasi jumlah pengaduan per merchant, dan jangan tulis isi pengaduan ke log.
5. Petugas perlu cara membalas dan mengubah status, misalnya di backoffice. **Tanpa itu jangan aktifkan flag, karena pengaduan tidak akan pernah dijawab.**

Aktifkan: `EXPO_PUBLIC_SUPPORT_TICKETS_ENABLED: "true"`.

Kedua flag ditambahkan ke `env` profil staging dan production di `eas.json`, serta ke environment yang dipakai OTA.

## Keputusan PM

- Pengaduan belum ada di PRD, dan PRD menyerahkan penyelesaian NEEDS_REVIEW ke alur pengaduan BNI. Sahkan cakupan dan siapa yang menjawab.
- Kontak Merchant Care memakai 1500146 dan merchantcare@bni.co.id dari halaman kontak BNI (`src/lib/merchant-care.ts`). Sahkan kontak ini untuk wondr Merchant, serta target waktu jawab. Aplikasi sengaja tidak menjanjikan waktu.
- Belum dibuat: lampiran foto, notifikasi saat dibalas, dan pengaduan dari CASHIER.
