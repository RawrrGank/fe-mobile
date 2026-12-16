# Handoff — Multi-outlet, OTP outlet, kasir per outlet (PRD v2.2 §3.15)

> Ditulis 15 Des 2026, diperbarui 16 Des 2026. **Status: kontrak API terbit, implementasi backend belum.** Kontrak M9 sudah
> ada di `../be-wondr-merchant/docs/openapi.yaml` dan itulah sumber kebenaran; bagian "Kontrak final" di bawah merangkum
> selisihnya dari rencana awal. Pekerjaan mobile: milestone **M10** di [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).
>
> Ekspor [`apidog/`](apidog/README.md) masih salinan kontrak **sebelum M9** (per 15 Des 2026) dan belum memuat endpoint di
> bawah. Jangan diedit manual: scrape ulang setelah `openapi.bundled.yaml` backend diimpor ulang ke Apidog.

## Ringkasan perubahan produk

- Satu merchant bisa punya **beberapa outlet** (maks. 10, minimal 1 aktif). Outlet pertama ("Utama", kode `<kode merchant>-01`)
  dibuat otomatis saat pengajuan disetujui. Merchant lama dimigrasikan dengan NMID dan QR yang sama.
- Setiap outlet punya **kode outlet**, **NMID + QRIS statis sendiri**, nama tampilan QRIS, alamat, kota, titik lokasi,
  **rekening pencairan**, status ACTIVE/INACTIVE, dan kasir.
- Tetap di level merchant: nama usaha, jenis usaha/MCC, MID, kode merchant, status SUSPENDED, modul POS, **katalog dan stok
  (bersama untuk semua outlet)**.
- **Tambah outlet, ubah data, ganti rekening, nonaktif/aktifkan outlet wajib OTP email** ke OWNER. Tidak ada review verifikator.
- Semua layar angka OWNER (Home, grafik 7 hari, mutasi, transaksi & laporan POS, settlement) punya **pemilih outlet** dengan
  pilihan "Semua outlet" (default) dan setiap outlet, termasuk outlet nonaktif.
- **Kasir** ditempatkan di satu outlet dan login dengan **kode outlet + username + password**. OWNER bisa memindahkan kasir
  tanpa OTP; kasir otomatis keluar.
- **Settlement per outlet** ke rekening outlet itu. Notifikasi `SETTLEMENT_SUCCESS` dan email menjadi satu ringkasan per jadwal
  berisi rincian per outlet.

## Kontrak final (16 Des 2026) — selisih dari rencana

Kontrak M9 sudah terbit di `../be-wondr-merchant/docs/openapi.yaml` (+ `components/schemas.yaml`, bagian **B6**). Tabel endpoint di bawah tetap
berlaku; yang berbeda atau baru ditetapkan saat kontrak ditulis:

| Topik | Kontrak final |
|---|---|
| Lokasi outlet | `location: { lat, lng }` (skema `GeoPoint`, sama dengan onboarding), **bukan** `latitude`/`longitude` datar. Kota = `cityCode` (kode dari `/reference/cities`) |
| `POST /outlets/changes` | Body `oneOf` per `type`. `outletId` **wajib** untuk `UPDATE`, `CHANGE_ACCOUNT`, `DEACTIVATE`, `ACTIVATE`; tidak dipakai untuk `CREATE`. Field asing ditolak 422 |
| Respons perubahan | `202 { changeId, type, outletId (null untuk CREATE), expiresAt, emailMasked, summary }` (`OutletChangePending`). `resend-otp` juga 202 dengan bentuk sama dan `expiresAt` baru |
| `confirm` | `CREATE` → **201** + header `Location`; jenis lain → **200**. Body keduanya `Outlet` (detail lengkap) |
| `GET /outlets` | Array tanpa paginasi (maks 10), item `OutletListItem`: `id, code, name, displayNameQris, address, cityCode, cityName, nmid, status, isPrimary, settlementAccount { id, accountNumberMasked, holderName, status } \| null, cashierCount, createdAt` |
| `GET /outlets/{id}` | `OutletListItem` + `location, cityQrisLabel, qrString, cashiers[], version, updatedAt` |
| `GET /outlets/{id}/history` | **Berpaginasi** (`page`, `size`). Item: `changeType, before, after` (objek field yang berubah, rekening termasking), `actorName, otpVerifiedAt, createdAt` |
| `GET /outlets/eligible-accounts` | `[{ id, accountNumberMasked, holderName, usedByOutlets: [{ id, code, name }] }]`; `id` dipakai sebagai `settlementAccountId` |
| Login kasir | `outletCode` **required** di skema (pola `^[a-z0-9]{4}-[0-9]{2}$`, mis. `k7q2-01`). Respons `user.outletId` + `user.outlet { id, code, name }` untuk header mode Kasir |
| Filter `outletId` | Kosong = semua outlet, **kecuali** `GET /qris/static` & `/qris/static/pdf`: kosong = outlet utama. Outlet merchant lain → 404 `OUTLET_NOT_FOUND` |
| `GET /merchant` | `outlets[]` (`id, code, name, nmid, status, isPrimary, settlementAccount`). `nmid` & `bankAccountMasked` level merchant **deprecated** (= outlet utama) |
| `GET /settlements/upcoming` | + `byOutlet[] { outlet, pendingCount, pendingGross, pendingMdr, pendingNet, account }`. `account` di akar = outlet terfilter (tanpa filter: outlet utama, deprecated) |
| `GET /pos/reports/sales` | + `outlet` (null = semua) dan `byOutlet[] { outlet, netSales, transactionCount }` (hanya tanpa `outletId`, selain itu null) |
| `GET /pos/reports/cashiers` | Satu baris per **kasir per outlet** (+ `outlet`); kasir yang dipindah bisa muncul dua kali |
| `GET /analytics/by-outlet` | `[{ outlet, status, total, count }]`, query `dateFrom`/`dateTo`, terbesar dulu |
| Item dengan `outlet { id, code, name }` | `PaymentListItem`, `Payment`, `DynamicQris`, `QrisStatic`, `OrderListItem`, `Order`, `SettlementListItem`, `Cashier` (+ `outlet.status`), `CashierSalesReportItem` |
| `OUTLET_INACTIVE` | 403 di login kasir; 409 di QR dinamis, checkout, cart/validate, serta saat menempatkan/memindah kasir ke outlet nonaktif |
| Notifikasi | `NotificationType` + `OUTLET_CHANGED` |

Mock: `npm run mock:api` di repo backend (Prism, port 4010). Prism melayani path **tanpa** prefix `/api/v1`
(mis. `http://localhost:4010/outlets`).

## Alur OTP perubahan outlet (OUT-07)

```
Form outlet ──POST /outlets/changes──► 202 { changeId, type, outletId, expiresAt, emailMasked, summary }
   │                                        │ (data BELUM berubah; OTP dikirim ke email OWNER)
   ▼                                        ▼
Layar OTP (6 digit, hitung mundur s.d. expiresAt, "Kirim ulang")
   ├─ POST /outlets/changes/{changeId}/resend-otp   → 202 + expiresAt baru (maks. 3 kali / 15 menit)
   ├─ POST /outlets/changes/{changeId}/confirm {otp} → 201 (CREATE) / 200 Outlet  → toast + kembali ke detail outlet
   └─ DELETE /outlets/changes/{changeId}             → 204 (tombol Batal)
```

- Validasi form (nama unik, batas 10 outlet, rekening valid, outlet terakhir yang aktif, transaksi PENDING) dijalankan backend
  **sebelum** OTP dikirim, jadi galat validasi muncul di form, bukan di layar OTP.
- OTP berlaku 5 menit, hangus setelah 5 kali salah, dan hanya berlaku untuk perubahan itu. Permintaan baru untuk outlet yang sama
  menggantikan permintaan lama.
- `409 OUTLET_CHANGE_CONFLICT` saat confirm berarti data outlet sudah berubah (mis. dari web). Tampilkan pesan dan muat ulang form.
- Sebelum meminta OTP untuk ubah **nama tampilan QRIS** atau **kota**, tampilkan peringatan: QR yang sudah tercetak tetap bisa
  dibayar (NMID sama), tetapi nama atau kota lama yang tampil di aplikasi pembayar, jadi sebaiknya dicetak ulang.

## Endpoint (kontrak M9)

| Endpoint | Dipakai di |
|---|---|
| `GET /outlets?status=` | Daftar outlet, sumber pemilih outlet |
| `GET /outlets/{id}`, `GET /outlets/{id}/history` | Detail outlet, riwayat perubahan |
| `GET /outlets/eligible-accounts` | Pemilih rekening (rekening aktif milik NIK OWNER, termasking, tanpa saldo) |
| `POST /outlets/changes` body `{ type, outletId?, data? }` | `type`: `CREATE`, `UPDATE`, `CHANGE_ACCOUNT`, `DEACTIVATE`, `ACTIVATE` |
| `POST /outlets/changes/{changeId}/confirm` `{ otp }`, `…/resend-otp`, `DELETE …/{changeId}` | Layar OTP |
| `GET /qris/static?outletId=` | QRIS statis outlet (kosong = outlet utama) |
| `POST /qris/dynamic` + `outletId` | Terima Pembayaran |
| `GET /payments`, `GET /analytics/revenue`, `GET /pos/orders`, `GET /pos/reports/{sales,cashiers}`, `GET /settlements*` + `?outletId=` | Pemilih outlet; kosong = semua outlet. Item punya `outlet { id, code, name }` |
| `POST /pos/orders/checkout/{cash,qris}`, `POST /pos/cart/validate` + `outletId` | Mode Kasir OWNER (CASHIER: dari token) |
| `POST /pos/cashiers` + `outletId`, `PATCH /pos/cashiers/{id}` + `outletId` | Form kasir, Pindah outlet |
| `POST /auth/cashier/login` + `outletCode` | Tab Kasir di layar login (**breaking**, rilis bersama backend) |

Contoh `data` untuk `CREATE`:

```jsonc
{ "name": "Kopi Senja Kemang", "displayNameQris": "KOPI SENJA KEMANG", "address": "Jl. Kemang Raya 10",
  "cityCode": "3174", "location": { "lat": -6.26, "lng": 106.81 }, "settlementAccountId": "uuid" }
```

`UPDATE` mengirim field yang diubah saja (tanpa `settlementAccountId`), `CHANGE_ACCOUNT` hanya `{ "settlementAccountId" }`,
`DEACTIVATE`/`ACTIVATE` tanpa `data`. Selain `CREATE`, `outletId` wajib.

## Galat baru

| Kode | Arti | Tampilan |
|---|---|---|
| `OUTLET_NAME_ALREADY_USED` (409) | Nama outlet sudah dipakai | Galat field nama |
| `OUTLET_LIMIT_REACHED` (409) | Sudah 10 outlet | Nonaktifkan tombol Tambah + pesan |
| `BANK_ACCOUNT_NOT_OWNED` (422) | Rekening bukan milik NIK OWNER | Galat field rekening |
| `BANK_ACCOUNT_ALREADY_LINKED` (409) | Rekening dipakai merchant lain | Galat field rekening |
| `OUTLET_HAS_PENDING_PAYMENTS` (409) | Masih ada QR dinamis / order QRIS PENDING | Pesan + tautan ke transaksi menunggu |
| `LAST_ACTIVE_OUTLET` (409) | Outlet aktif terakhir | Pesan |
| `OTP_INVALID`, `OTP_EXPIRED`, `OTP_RESEND_LIMIT` | Sama dengan OTP registrasi | Layar OTP |
| `OUTLET_CHANGE_NOT_FOUND` (404) | Permintaan kedaluwarsa/dibatalkan/diganti | Kembali ke form, minta OTP lagi |
| `OUTLET_CHANGE_CONFLICT` (409) | Data outlet berubah sejak permintaan | Muat ulang form |
| `OUTLET_NOT_FOUND` (404) | Outlet tidak ada / milik merchant lain | Muat ulang daftar outlet |
| `OUTLET_INACTIVE` (403 login / 409 transaksi & penempatan kasir) | Outlet nonaktif | Login kasir: "Outlet tidak aktif"; Terima Pembayaran/checkout: pesan + pilih outlet lain |

Login kasir dengan kode outlet yang salah dibalas `401 INVALID_CREDENTIALS` umum ("Kode outlet, username, atau password salah")
dan ikut dihitung untuk penguncian 5 kali gagal.

## Perubahan layar mobile

| Area | File (perkiraan) | Perubahan |
|---|---|---|
| Pemilih outlet | `src/app/(main)/home.tsx`, store Zustand | Pill outlet di Home dipakai di mode real (hapus label outlet ganda, lihat `mobile-ux-review.md`); simpan `selectedOutletId` (null = semua) dan kirim `outletId` ke semua service angka |
| Outlet (baru) | `src/app/(main)/outlets/*` | Daftar, detail (QR statis outlet, kasir, rekening, riwayat), form tambah/ubah, pemilih rekening, nonaktif/aktifkan, layar OTP |
| QRIS statis / Terima Pembayaran | layar `M.qris`, `M.dynman` | Pilih outlet aktif (otomatis bila satu); tampilkan nama outlet + NMID outlet |
| Mutasi & detail | `M.trxl`, `M.trxd` | Kolom/label outlet; filter outlet |
| Settlement | `settlements/index.tsx`, `[id].tsx`, `services/settlements.ts` | `outlets` dari `GET /outlets` (bukan `[]`), kirim `outletId`; detail menampilkan outlet + rekening tujuan |
| Kasir & login | form kasir, tab Kasir login | Field outlet penempatan + aksi Pindah outlet; field **Kode outlet** (diingat perangkat via SecureStore/AsyncStorage) |
| Mode Kasir OWNER | `M.khome` | Pilih outlet sebelum transaksi, tampilkan outlet aktif di header, bisa diganti |
| Notifikasi | pusat notifikasi | Tipe `OUTLET_CHANGED` → detail outlet; `SETTLEMENT_SUCCESS` ringkasan per jadwal (rincian per outlet) |

## Mock / fixture

Fixture sudah punya dua outlet (`Kopi Senja – Tebet/Kemang`). Lengkapi dengan `code`, `nmid`, `status`, `settlementAccount`
(dua rekening berbeda milik nasabah yang sama), dan OTP mock tetap (mis. `123456`) agar alur OTP bisa didemokan tanpa backend.

## Checklist uji

- OTP: benar, salah 5 kali, kedaluwarsa, kirim ulang ke-4 dalam 15 menit, konfirmasi setelah data diubah di web (409).
- Rekening: pilihan hanya rekening milik OWNER; dua outlet boleh rekening sama; ganti rekening → settlement berikutnya ke rekening baru.
- Pemilih outlet: angka "Semua outlet" = jumlah per outlet di Home, grafik, laporan, dan settlement.
- Kasir: kode outlet salah ditolak dengan pesan umum; outlet nonaktif ditolak; dipindah outlet → sesi berakhir dan harus login ulang dengan kode baru.
- Outlet nonaktif: tidak bisa membuat QR dinamis atau checkout, tetapi transaksi dan QR statisnya tetap tampil.
