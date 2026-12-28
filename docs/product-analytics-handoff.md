# Handoff: analytics produk (pemakaian aplikasi)

Mengukur metrik usulan di [README](../README.md#ukuran-keberhasilan-usulan). Bukan laporan penjualan merchant. Aplikasi sudah mencatat dan mengantrekan event; mode real dikunci `EXPO_PUBLIC_PRODUCT_ANALYTICS_ENABLED` karena backend belum punya endpoint penerima. Mode demo tidak mengirim apa pun.

> **Perlu keputusan PM dan legal** sebelum flag diaktifkan: metriknya, bawaan aktif dengan pilihan mematikan (sekarang) atau persetujuan dulu, masa simpan, dan penyebutannya di kebijakan privasi.

## Endpoint

`POST /telemetry/events`, tanpa token, balas 204.

```json
{
  "installId": "uuid",
  "app": { "version": "0.1.13", "updateId": "uuid|null", "channel": "staging", "platform": "android" },
  "events": [{
    "id": "uuid", "name": "checkout_failed", "at": "2026-12-28T03:00:00.000Z", "sessionId": "uuid",
    "role": "CASHIER", "screen": "/kasir/checkout", "props": { "method": "CASH", "reason": "INSUFFICIENT_STOCK" }
  }]
}
```

- Maksimal 50 event per permintaan. `events[].id` unik: kiriman ulang diabaikan, bukan ditolak.
- 4xx selain 401, 404, 408, dan 429 membuat aplikasi membuang kiriman itu. Galat lain dicoba lagi setelah 5 menit. Antrean di HP maksimal 200 event, yang terlama dibuang.
- Endpoint terbuka, jadi pasang rate limit dan batas ukuran, tolak nama event atau properti di luar daftar, dan jangan simpan alamat IP bersama event.

## Event

| Nama | Properti |
| --- | --- |
| `screen_view` | tidak ada; `screen` berisi pola rute, mis. `/transactions/[id]` |
| `onboarding_submitted` | `kind`: `first`, `revision` |
| `pos_activated` | tidak ada |
| `checkout_succeeded` | `method`: `CASH`, `QRIS`, `CPM`; `status` order saat dibuat |
| `checkout_failed` | `method`; `reason`: kode galat, `HTTP_<status>`, `NETWORK`, atau `UNKNOWN` |
| `receipt_exported` | `format`: `png`, `pdf`, `text`; `action`: `share`, `save`, `print` |
| `shift_closed` | `balanced` |

## Cara menghitung metrik

| Metrik | Sumber |
| --- | --- |
| Titik putus pendaftaran | `screen_view` pada `/onboarding/*` sampai `onboarding_submitted`, per `installId` |
| Checkout berhasil | `checkout_succeeded` dibanding `checkout_failed`. QRIS yang tampil masih PENDING; pelunasannya dari tabel order |
| Sesi tanpa crash | Sentry |
| Waktu ke pembayaran pertama, adopsi POS 7 hari, merchant aktif per minggu | Query database backend. Event tidak memuat ID merchant, jadi tidak bisa menghitungnya |

## Privasi

- Tidak ada nama, email, nominal, nomor transaksi, isi formulir, pesan galat, atau ID akun/merchant/outlet.
- `installId` acak dan dibuat aplikasi. Mematikan "Bantu perbaiki aplikasi" di Akun → Keamanan atau Profil Kasir membuang antrean dan mengganti ID.
- Event baru wajib ditambahkan ke tipe `EventProps` di [product-analytics.ts](../src/services/product-analytics.ts) dan tabel di atas.
