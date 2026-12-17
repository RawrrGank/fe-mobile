# Handoff — Settlement, rekening wondr simulasi, ONB-12 & ONB-13 (PRD v2.1 §3.14)

> Catatan historis sebelum M9. Status implementasi terbaru ada di [audit integrasi](frontend-integration-audit.md).

> Ditulis 15 Des 2026, diselaraskan dengan `main` (commit `c7ad993`). **Status: layar settlement + adapter mock sudah ada
> (M8 mobile); integrasi backend belum dikerjakan (M9 mobile)** — lihat `IMPLEMENTATION_PLAN.md` dan `project-context.md`.
> Backend `be-wondr-merchant` sudah siap (milestone M8 backend).
> Kontrak: `../be-wondr-merchant/docs/openapi.yaml` (tag `Settlement`, `Onboarding`, `Notifications`) — sumber kebenaran.
>
> **Pembaruan PRD v2.2 (15 Des 2026):** settlement akan menjadi **per outlet** dan rekening dipilih per outlet. M9 backend
> sudah dirilis 17 Des 2026, jadi catatan "backend tidak mengenal outlet" di bawah **tidak berlaku lagi**: settlement kini per
> outlet, item membawa `outlet`, dan `GET /settlements/upcoming` punya `byOutlet[]`. Perubahan berikutnya ada di
> [`multi-outlet-handoff.md`](multi-outlet-handoff.md) (M10 mobile).

## Ringkasan perubahan produk

- Dana QRIS dicairkan (settlement simulasi) ke **rekening simulasi wondr** milik pemilik usaha. Rekening + akun nasabah dibuat
  SUPER_ADMIN di fe-backoffice (menu Rekening Simulasi).
- Jadwal: **5 kali sehari** pukul **08.00, 11.00, 14.00, 17.00, 20.00 WIB**; tiap settlement berisi transaksi sejak jadwal
  sebelumnya. Jadwal fixture `SETTLEMENT_WINDOWS` di `src/mocks/fixtures.ts` sudah sama — yang belum ada adalah data asli.
- Hanya QRIS `SUCCESS` (bukan tunai, `NEEDS_REVIEW`, atau order `REFUNDED`); dana bersih = bruto − MDR.
- Settlement bisa `FAILED` (rekening belum terhubung/nonaktif) — transaksinya ikut di jadwal berikutnya.
- Notifikasi baru `SETTLEMENT_SUCCESS` (link `/settlements/{id}`) + email laporan ke OWNER.
- **ONB-12:** nomor rekening di onboarding harus rekening simulasi wondr yang terdaftar, aktif, belum dipakai merchant lain, dan
  nama pemegangnya sama dengan nama pemilik rekening di pengajuan.
- **ONB-13:** langkah pertama pendaftaran (rekening + No. HP, sebelum akun dibuat) kini punya API publik untuk mengecek
  rekening dan mencocokkan nomor HP dengan HP yang terdaftar di rekening simulasi (diisi admin di fe-backoffice).

## Endpoint

| Endpoint | Isi |
|---|---|
| `GET /settlements?status&dateFrom&dateTo&page&size` | Daftar settlement OWNER (terbaru dulu) |
| `GET /settlements/upcoming` | Dana belum dicairkan + jadwal berikutnya + rekening tujuan |
| `GET /settlements/{id}` | Detail + `payments[]` (404 bila milik merchant lain) |
| `GET /payments/{id}` | Field baru `settlementId` (null = belum dicairkan) |

Bentuk respons (ringkas):

```jsonc
// item GET /settlements
{ "id": "uuid", "status": "SUCCESS", "periodStart": "…+07:00", "periodEnd": "…+07:00",
  "transactionCount": 3, "grossAmount": 823000, "mdrAmount": 2250, "netAmount": 820750,
  "accountNumberMasked": "1234**7890", "accountHolderName": "Budi Santoso", "failureReason": null, "createdAt": "…+07:00" }
// detail = item + "payments": [{ "paymentId", "source", "amount", "mdrAmount", "netAmount", "referenceNo", "paidAt" }]
// GET /settlements/upcoming
{ "pendingCount": 4, "pendingGross": 150000, "pendingMdr": 0, "pendingNet": 150000,
  "scheduleWib": ["08:00","11:00","14:00","17:00","20:00"], "nextSettlementAt": "2026-12-15T14:00:00+07:00",
  "lastSettlementRunAt": "…", "account": { "accountNumberMasked": "1234**7890", "holderName": "…", "status": "ACTIVE" } }
```

Galat onboarding baru (dari `PUT /onboarding/application`, `POST …/submit`; ringkasan `GET …/summary` juga memuat item
`bankAccount.*` bila bermasalah):

| Kode | HTTP | Arti |
|---|---|---|
| `BANK_ACCOUNT_NOT_FOUND` | 422 | Nomor rekening tidak terdaftar / nonaktif di wondr (detail field `bankAccount.accountNumber`) |
| `BANK_ACCOUNT_HOLDER_MISMATCH` | 422 | Nama pemilik rekening ≠ nama pemegang rekening wondr (field `bankAccount.accountHolderName`) |
| `BANK_ACCOUNT_ALREADY_LINKED` | 409 | Rekening sudah dipakai merchant lain |

## ONB-13 — Cek rekening + No. HP sebelum registrasi

`POST /onboarding/bank-account/check` — **publik (tanpa token)**, rate limit 10 percobaan / 15 menit per IP (429 + `Retry-After`).

```jsonc
// request
{ "accountNumber": "1234567890", "phone": "081234567890" }   // phone format lokal 08… (10–15 digit)
// 200 — selalu 200 untuk hasil cek; 422 hanya untuk format salah
{ "data": { "status": "VALID", "phoneMatches": true, "holderNameMasked": "RI** LE*****" } }
```

| `status` | `phoneMatches` | Arti & aksi di mobile |
|---|---|---|
| `VALID` | `true` | Rekening & HP cocok → lanjut (`next(2)`); tampilkan `holderNameMasked` bila perlu |
| `VALID` | `false` | HP beda dengan data rekening → `/register/phone-mismatch` (nama tidak dikirim) |
| `VALID` | `null` | Rekening belum punya data HP di admin → lewati cek HP, lanjut |
| `NOT_FOUND` | `null` | "Nomor rekening tidak terdaftar atau tidak aktif di wondr" — tetap di langkah ini |
| `ALREADY_LINKED` | `null` | "Rekening sudah dipakai merchant lain" — tetap di langkah ini |

Pekerjaan di `src/app/register/account.tsx`:
- Ganti blok `if (!useMock) { Alert.alert("Pendaftaran belum tersedia", …) }` dan pencocokan `DUMMY_ACCOUNT.registeredPhone`
  dengan panggilan service baru (mis. `onboarding.checkBankAccount({ accountNumber, phone: "0" + phone })` — state `phone`
  disimpan tanpa `0` depan; lihat `toLocalPhone` di `src/lib/format.ts`). Mock: pertahankan perilaku `DUMMY_ACCOUNT`.
- Tangani 429 (`ApiError.status === 429`) dengan pesan coba lagi nanti.
- **Pembaruan HP digital** (`phone-mismatch` → `phone-ktp` → `phone-liveness`) tetap simulasi: tidak ada API untuk mengubah HP
  rekening; setelah alur itu selesai, lanjutkan pendaftaran seperti sekarang (`phoneUpdatedDigitally = true`). OCR KTP dan
  liveness juga tetap simulasi (e-KYC produksi di luar cakupan PRD).
- Catatan urutan: register akun → OTP → login tetap mengikuti `TODO(BE)` yang ada (keputusan urutan OTP bersama PM). Cek ini
  tidak butuh token, jadi bisa dipakai di langkah 1 apa pun urutan berikutnya. Validasi final rekening tetap terjadi saat
  `PUT /onboarding/application` & submit (ONB-12, tabel galat di atas).

## Pekerjaan

| Area | File (saat ini) | Perubahan |
|---|---|---|
| Service | `src/services/settlements.ts` (sudah ada, real = `TODO(BE)` mengembalikan `null`), `src/mocks/settlements.ts` | Isi adapter real: `GET /settlements` + `GET /settlements/upcoming` untuk `list()`, tambah `detail(id)` → `GET /settlements/{id}`. Petakan ke `SettlementHistory`: `hours` dari `scheduleWib`, `next` dari `nextSettlementAt`, `accountMasked` dari `account.accountNumberMasked`, `pendingCount`/`pendingAmount` dari `pendingCount`/`pendingNet`. Backend tidak mengenal outlet → `outlets: []` dan parameter `outletId` diabaikan di mode real |
| Tipe | `src/types.ts` (`Settlement`) | Tambah `status`, `failureReason`, `accountNumberMasked`, `accountHolderName` |
| Beranda tab Settlement | `src/app/(main)/home.tsx` | Sudah memakai `settlements.list`. Kartu "Total settlement terakhir" = settlement `SUCCESS` terbaru; sembunyikan pemilih outlet di mode real |
| Layar daftar & detail | `src/app/(main)/settlements/index.tsx`, `[id].tsx` (sudah ada) | Hapus label "Demo settlement QRIS" di mode real; detail memakai `detail(id)` (bukan mencari di hasil `list`), tampilkan status, `failureReason` untuk `FAILED`, daftar transaksi → `/transactions/[id]`; paginasi daftar (`usePagedList`) |
| Komponen | `src/components/home/settlement-groups.tsx` | Tampilkan status asli (Berhasil/Gagal) |
| Notifikasi | `src/services/notifications.ts`, `src/app/(main)/notifications.tsx` | Tambah `SETTLEMENT_SUCCESS` ke `NotificationType`, ke peta `ICON` (Record wajib lengkap, mis. `"wallet"`), dan `notificationTarget` → `/settlements/[id]` dari link `/settlements/{id}`. Tanpa ini notifikasi jatuh ke `default` (membuka status onboarding) |
| Akun | `src/app/(main)/account.tsx` | Label "Rekening settlement" → "BNI wondr (simulasi) {masked}" |
| Pendaftaran langkah 1 | `src/app/register/account.tsx`, `src/services/onboarding.ts` | Cek rekening + HP via `POST /onboarding/bank-account/check` (ONB-13, lihat bagian di atas) |
| Onboarding | `src/app/onboarding/review.tsx`, `src/app/register/account.tsx` | Petakan 3 kode galat di atas ke pesan ramah + arahkan ke langkah Rekening. Teks "Cek ketentuan jenis rekening": rekening wondr simulasi yang sudah didaftarkan admin, aktif, atas nama pemilik sesuai KTP |
| Konteks | `docs/project-context.md` | Perbarui setelah selesai (saat ini menyebut layar settlement belum ada) |

Catatan teknis: aturan lint `react-hooks/purity` menolak `Date.now()` saat render — hitung "jadwal sudah lewat" saat data dimuat.
Semua perubahan JS/TS → cukup OTA (`eas update`), tidak perlu APK baru.

## Kriteria selesai

- Mode real: tab Settlement, daftar, dan detail memakai data backend, termasuk settlement `FAILED`.
- Jadwal berikutnya benar (mis. pukul 12.30 WIB → 14.00; setelah 20.00 → 08.00 besok).
- Notifikasi `SETTLEMENT_SUCCESS` membuka detail settlement.
- Submit onboarding dengan rekening tak terdaftar/nama beda/dipakai merchant lain menampilkan pesan yang jelas.
- Langkah 1 pendaftaran (mode real) tidak lagi berhenti di "Pendaftaran belum tersedia": rekening tak terdaftar / dipakai
  merchant lain ditolak di layar itu, HP beda membuka alur `phone-mismatch`, HP cocok lanjut.
- Mode mock tetap berjalan; `npm run typecheck` & `npm run lint` lulus.

## Cara mencoba dengan backend lokal

1. Buat rekening + nomor HP di fe-backoffice (SUPER_ADMIN → Rekening Simulasi) untuk mencoba ONB-13.
2. Backend: `npm run migrate`; `npm run seed:merchant -- --with-payments` (merchant demo + rekening wondr + pembayaran) atau
   `npm run sim:backfill -- --apply` untuk merchant lama.
3. fe-backoffice (SUPER_ADMIN) → **Settlement** → **Jalankan settlement sekarang** agar tidak perlu menunggu jadwal.
4. `EXPO_PUBLIC_API_BASE_URL` harus menyertakan `API_PREFIX` backend (lokal tim saat ini `/api`).
