# Handoff — Multi-outlet, OTP outlet, kasir per outlet (PRD v2.2 §3.15)

> Ditulis 15 Des 2026. **Status: rencana.** Backend merencanakan fitur ini sebagai **M9 backend**
> (`../be-wondr-merchant/docs/IMPLEMENTATION_PLAN.md`), dan kontrak OpenAPI-nya **belum dirilis**. Nama endpoint dan field di
> bawah adalah rencana dari implementation plan backend. Setelah kontrak terbit, `../be-wondr-merchant/docs/openapi.yaml` yang
> menjadi sumber kebenaran. Pekerjaan mobile: milestone **M10** di [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).
>
> Ekspor [`apidog/`](apidog/README.md) adalah salinan kontrak yang **berlaku sekarang** (path-nya identik dengan
> `openapi.yaml` backend per 15 Des 2026) dan belum memuat endpoint di bawah. Jangan diedit manual: scrape ulang setelah kontrak
> M9 dipublikasikan ke Apidog.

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

## Alur OTP perubahan outlet (OUT-07)

```
Form outlet ──POST /outlets/changes──► 202 { changeId, expiresAt, emailMasked, summary }
   │                                        │ (data BELUM berubah; OTP dikirim ke email OWNER)
   ▼                                        ▼
Layar OTP (6 digit, hitung mundur s.d. expiresAt, "Kirim ulang")
   ├─ POST /outlets/changes/{changeId}/resend-otp   → 202 (maks. 3 kali / 15 menit)
   ├─ POST /outlets/changes/{changeId}/confirm {otp} → 200/201 Outlet  → toast + kembali ke detail outlet
   └─ DELETE /outlets/changes/{changeId}             → 204 (tombol Batal)
```

- Validasi form (nama unik, batas 10 outlet, rekening valid, outlet terakhir yang aktif, transaksi PENDING) dijalankan backend
  **sebelum** OTP dikirim, jadi galat validasi muncul di form, bukan di layar OTP.
- OTP berlaku 5 menit, hangus setelah 5 kali salah, dan hanya berlaku untuk perubahan itu. Permintaan baru untuk outlet yang sama
  menggantikan permintaan lama.
- `409 OUTLET_CHANGE_CONFLICT` saat confirm berarti data outlet sudah berubah (mis. dari web). Tampilkan pesan dan muat ulang form.
- Sebelum meminta OTP untuk ubah **nama tampilan QRIS** atau **kota**, tampilkan peringatan: QR yang sudah tercetak tetap bisa
  dibayar (NMID sama), tetapi nama atau kota lama yang tampil di aplikasi pembayar, jadi sebaiknya dicetak ulang.

## Endpoint (rencana M9 backend)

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
  "cityCode": "3174", "latitude": -6.26, "longitude": 106.81, "settlementAccountId": "uuid" }
```

`UPDATE` mengirim field yang diubah saja (tanpa `settlementAccountId`), `CHANGE_ACCOUNT` hanya `{ "settlementAccountId" }`,
`DEACTIVATE`/`ACTIVATE` tanpa `data`.

## Galat baru (rencana)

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
| `OUTLET_INACTIVE` (403 login / 409 transaksi) | Outlet nonaktif | Login kasir: "Outlet tidak aktif"; Terima Pembayaran/checkout: pesan + pilih outlet lain |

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
