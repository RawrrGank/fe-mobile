# Rencana Test Jest

Analisis kebutuhan test berdasarkan kode per 23 Des 2026. Pelengkap [TESTING_STRATEGY.md](TESTING_STRATEGY.md), yang berisi skenario manual dan smoke test.

## Kondisi saat ini

- Jest 30 dengan preset `jest-expo`, alias `@/`, dan `jest.setup.ts` yang me-mock `expo-router`, `expo-speech`, dan `expo-secure-store`.
- Ada 4 file test dengan 13 kasus: `cart-store`, `format`, `home-service`, `logout`.
- **`@testing-library/react-native` belum terpasang**, jadi belum ada test komponen UI.
- Belum ada test untuk `lib/validation`, `lib/date-range`, `services/http`, store selain cart, hook, dan komponen.

## Prasyarat

```bash
npx expo install -- --save-dev @testing-library/react-native
```

Tambahkan `@testing-library/jest-native` hanya jika perlu matcher tambahan. RNTL v12.4 ke atas sudah menyertakan matcher bawaan. Tambahkan mock `react-native-reanimated`, `expo-haptics`, dan `expo-image` di `jest.setup.ts` saat komponen yang memakainya mulai dites. Tambahkan juga `testEnvironment` per file (`@jest-environment node`) untuk test service murni bila perlu.

## Prioritas

| Prioritas | Lapisan | Alasan |
| --- | --- | --- |
| P0 | `lib`, `store`, `services` | Logika uang, sesi, dan kontrak API. Murah dites dan paling berisiko jika salah. |
| P1 | `hooks` | Logika alur (pagination, countdown, step nav) yang dipakai banyak layar. |
| P2 | Komponen `ui/` (atomic design) | Dipakai di seluruh layar. Satu bug berdampak luas. |
| P3 | Komponen fitur (`pos`, `reports`, `payments`, `onboarding`) | Dites sebagai integrasi ringan, setelah P0–P2. |
| Di luar Jest | Layar `src/app/`, QR/ekspor, kamera, push | Dicek manual di perangkat atau E2E (Maestro/Detox). |

## P0 — `src/lib`

| File | Yang dites |
| --- | --- |
| `validation.ts` | `passwordRules` (tiap aturan), `isEmail`, `accountSchema`, `ktpSchema` (NIK 16 digit), `ownerDetailsSchema`, `businessInfoSchema`, `addressSchema`, `qrisDisplayNameSchema`, `parseBusinessLocation` / `formatBusinessLocation` (bolak-balik, input rusak, `undefined`). |
| `format.ts` | Tambah kasus untuk `ddmmyyyyToIso` / `isoToDdmmyyyy` / `maskDate`, `toLocalPhone` / `fromLocalPhone`, `percent` (positif, negatif, nol), `fileSize`, `wibDay` di sekitar 00.00 WIB dengan zona waktu perangkat berbeda, `greeting` (batas jam). |
| `date-range.ts` | `wibRange` untuk `today`, `yesterday`, `7d`, `30d` dengan `now` tetap, termasuk batas tengah malam. `rangeLabel`. |
| `routing.ts` | `stepRoute` membatasi nilai di bawah 1 dan di atas 10. Semua `STEP_ROUTES` terdefinisi. |
| `match-city.ts` | Kecocokan nama, huruf besar/kecil, tidak ada kecocokan. |
| `cashier-outlet-code.ts` | `outletCodePattern` (valid dan tidak valid), `readOutletCode` / `rememberOutletCode`. |
| `errors.ts` | `errorMessage` (fallback), `fieldErrors` dari `ApiError`. |

## P0 — `src/store`

| Store | Yang dites |
| --- | --- |
| `cart-store` | Sudah ada. Tambah diskon, kuantitas nol menghapus baris, `clear`, total dengan banyak baris. |
| `session-store` (180 baris) | Login, logout, refresh token, pemulihan sesi dari secure store, status onboarding vs aktif, sesi OWNER vs kasir. |
| `onboarding-store` | Pengisian draft per langkah, reset menghapus foto dan status, kelengkapan data. |
| `pos-store`, `outlet-store`, `active-qr-store`, `in-app-banner-store`, `payment-voice-store`, `merchant-status-store` | State awal, aksi set/clear, banner antre dan hilang. |

## P0 — `src/services`

Mock mode (`EXPO_PUBLIC_USE_MOCK=true`) dan adapter real diuji terpisah. Untuk adapter real, mock `fetch` global.

| Service | Yang dites |
| --- | --- |
| `http.ts` | Bearer header, respons 204, envelope `data`, `ApiError` dengan `FieldError`, 401 lalu refresh sukses lalu retry satu kali, refresh gagal lalu logout. |
| `upload.ts` | `documentMime`, `productImageMime` (JPG/PNG/PDF, MIME tidak didukung), batas `MAX_PRODUCT_IMAGE_BYTES`, `MAX_PRODUCT_IMAGES`. |
| `auth.ts` | Payload `/auth/register`, `purpose: REGISTRATION`, OTP 6 digit, rate limit, email/HP duplikat. |
| `onboarding.ts` | Simpan pengajuan, ringkasan belum lengkap tidak memanggil submit, revisi foto, reset. |
| `orders.ts`, `pos.ts` | Checkout tunai (kembalian, diskon), QRIS Rp0 ditolak, reservasi stok, refund ganda dan di luar 7 hari ditolak, stok negatif dan catatan koreksi, kategori duplikat atau berisi produk. |
| `reports.ts`, `analytics.ts`, `home.ts` | Agregasi per periode, refund dicatat pada tanggal refund, ringkasan hari WIB, maksimal lima transaksi terbaru. |
| `payments.ts`, `settlements.ts`, `notifications.ts`, `cashiers.ts`, `outlets.ts` | Path, query, payload, pemetaan status, kasir nonaktif atau wajib ganti password. |

Smoke test manual 66 pemeriksaan di `TESTING_STRATEGY.md` bisa dipindahkan ke Jest sebagai regresi otomatis.

## P1 — `src/hooks`

Gunakan `renderHook` dan `jest.useFakeTimers()`.

| Hook | Yang dites |
| --- | --- |
| `use-countdown` | Hitung mundur, berhenti di nol, reset. |
| `use-paged-list` | Halaman pertama, muat berikutnya, akhir data, refresh, error. |
| `use-step-nav` | Maju, mundur, batas langkah. |
| `use-application-draft` | Muat dan simpan draft, reset. |
| `use-payment-request`, `use-payment-voice-feed` | Status berubah, polling berhenti saat selesai. |
| `use-logout` | Sudah ada (`logout.test.ts`). |
| `use-copy`, `use-keyboard-visible`, `use-outlet-filter`, `use-outlets`, `use-stock-outlet`, `use-note-templates` | Keadaan awal dan transisi utama. |

## P2 — Komponen UI (atomic design)

Catatan struktur: [AGENTS.md](../AGENTS.md) menyatakan tidak ada folder `atoms`. Elemen dasar berada di `molecules/`. Rencana di bawah mengikuti struktur ini. Test ditaruh di `src/components/ui/__tests__/` atau berdampingan sebagai `*.test.tsx`.

### Elemen dasar (di `molecules/`)

| Komponen | Yang dites |
| --- | --- |
| `AppText` | Varian dan warna menghasilkan style yang benar, children tampil. |
| `Button` | Varian, label tampil, `onPress` terpanggil, `disabled` dan `loading` mencegah `onPress`, `accessibilityState`. |
| `Icon` | Nama valid dirender. Nama tidak dikenal dicegah TypeScript dan tidak dites (di renderer test melempar error). |
| `Logo` | Render tanpa error (snapshot kecil). |

### Molecules

| Komponen | Yang dites |
| --- | --- |
| `TextField`, `PhonePrefix` | Label, error tampil, `onChangeText`, secure entry, `PhonePrefix` menampilkan +62. |
| `PasswordRules` | Tiap aturan lolos atau gagal sesuai input. |
| `Segmented` | Opsi aktif, `onChange` dengan nilai yang benar. |
| `FlatRow`, `SummaryCard` | Label, nilai, `onPress` opsional. |
| `ScheduleStepper` | Tambah, kurangi, batas minimum dan maksimum. |
| `QrisFab` | Tampil dan `onPress`. |
| `misc.tsx` | `Badge`, `Checkbox` (toggle), `Divider`, `EmptyState`, `ErrorView` (tombol retry), `LoadingView`, `Notice`, `OptionCard` (terpilih, `onPress`), `Hero`. |
| `list.tsx` | `Card`, `Chip` / `ChipRow` (terpilih), `InfoRow`, `ListItem` (`onPress`), `PagedFooter` (loading, akhir, muat lagi), `Stat`, `Stepper`. |

### Organisms

| Komponen | Yang dites |
| --- | --- |
| `Keypad` | Tiap tombol memanggil `onKey` dengan nilai yang benar, tombol hapus. |
| `SelectField` | Buka sheet, pilih opsi, nilai dan placeholder tampil, error. |
| `BottomSheet`, `SheetOption` | Tampil dan tersembunyi sesuai `visible`, `onClose`, opsi terpilih. |
| `RangeCalendar` | Pilih tanggal awal dan akhir, urutan terbalik ditukar, batas tanggal. |
| `InAppBannerHost` | Menampilkan banner dari `in-app-banner-store`, hilang otomatis, tutup manual. |

### Template

| Komponen | Yang dites |
| --- | --- |
| `Screen`, `ScreenTitle` | Judul, tombol kembali, children, mode scroll atau tidak. Render dalam `SafeAreaProvider`. |

### Aturan lintas lapisan

- Semua komponen `ui/` hanya diimpor lewat `ui/index.ts`. Satu test impor memastikan setiap ekspor terdefinisi (menangkap barrel yang rusak setelah pemindahan `atoms` ke `molecules`).
- Dites lewat perilaku (`getByText`, `getByRole`, `fireEvent.press`), bukan detail style, kecuali untuk varian.
- Snapshot hanya untuk komponen statis kecil seperti `Logo`.

## P3 — Komponen fitur

| Area | Yang dites |
| --- | --- |
| `reports/period.ts`, `reports/summary-tab`, `period-sheet`, `recap-sheet` | Logika periode (murni), tab ringkasan dengan data kosong, error, dan data. |
| `pos/cart-lines`, `receipt`, `order-row`, `stock-badge`, `stock-change-sheet`, `pos/sales/*` | Total dan kembalian, label stok (habis, menipis, aman), refund hanya jika boleh. |
| `payments/status-text`, `payments/ipad-qr-layout.ts`, `pending-qr-row` | Teks status per status, kalkulasi layout (murni). |
| `onboarding/*`, `register/*`, `auth/*` | Validasi form tampil, tombol lanjut nonaktif sampai valid. |
| `home/*`, `settlements/*`, `outlets/*` | Kondisi kosong, error, dan data. Nominal nol tidak tampil saat data gagal dimuat. |

## Urutan pengerjaan

1. Pasang RNTL dan tambah mock di `jest.setup.ts`.
2. P0 `lib` (`validation`, `date-range`, `routing`, `errors`, tambahan `format`).
3. P0 `services/http` dan `store/session-store`.
4. P0 service mock `orders`, `pos`, `reports`, `auth`, `onboarding`.
5. P1 hooks.
6. P2 UI: elemen dasar, molecules, organisms, template, lalu test barrel.
7. P3 komponen fitur.
8. Tambah `jest --coverage` dengan target awal: `lib` 90%, `store` 80%, `services` 70%, `components/ui` 70%.

## Perkiraan jumlah

Sekitar 12 file test `lib`/`store`, 10 file `services`, 8 file `hooks`, dan 12 file `ui`, dengan total 150–200 kasus.
