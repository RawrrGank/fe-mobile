# Audit Instruktur: kode vs materi Sesi 1–8

Branch `refactor/mobile-data-and-state`, 23 Des 2026. Sumber materi: `docs/brain-react-native-bni-odp.md`. Audit statis, read-only. **Pembaruan 23 Des:** butir yang ditangani AUD-01 – 10 sudah diperbarui di lampiran; bagian Vonis dan daftar gap di bawah masih menggambarkan keadaan sebelum perbaikan. Typecheck, lint, test, dan expo-doctor **tidak dijalankan**. Aturan regulasi, Play, dan versi ditulis "menurut materi".

Legenda: ✅ diterapkan maksimal · 🟡 sebagian / belum konsisten · ❌ belum · ➖ tidak relevan atau di luar kode

## Vonis

Belum semua diterapkan. Bagian yang kuat: state dan sesi (Zustand + Immer + SecureStore + HydrationGate), TanStack Query beserta lifecycle-nya, Firestore Rules, cleanup listener, sekitar 1.100 test, dan peta Leaflet lewat WebView. Yang kurang ada di bagian navigasi dan interaksi Sesi 3 (Bottom Tabs, modal route, Slide-to-Confirm), privacy guard di Sesi 1, privasi lokasi dan UU PDP, serta kesiapan rilis.

| Rubrik Sesi 8 | Bobot | Status |
|---|---|---|
| Alur (Auth → Tabs → Detail/Modal) | 25% | 🟡 Bottom Tabs dan modal route tidak ada |
| Backend + State | 25% | ✅ dengan catatan bug B |
| UX + Maps/Firestore | 20% | ✅ belum ada skeleton |
| Test + Build | 15% | 🟡 tanpa expo-doctor/test gate sebelum build, `expo-dev-client` tidak ada |
| Demo | 15% | ➖ |

Pembaruan 23 Des 2026 (kedua): AUD-15, 17-22, 26-32 selesai di branch lokal `feat/audit-w4-w6` (belum di-PR dan belum diuji di perangkat). Baris bertanda "(branch)" mengacu ke sana; ringkasan rubrik dan daftar gap di atas belum dihitung ulang.

## Temuan yang sudah dicek ulang di source

- **Bug A** `src/app/(main)/home.tsx:71-72,85`: `loadSettlements` me-return `undefined` saat tab ≠ `"set"`, dan `useApiQuery` dipanggil tanpa `enabled`. Hal ini melanggar aturan di `src/hooks/use-api-query.ts:9-10` sendiri, sehingga TanStack menganggapnya galat di tab default.
- **Bug B** `src/store/session-store.ts:106,127`: saat restore ditolak atau akun nonaktif, kode hanya memanggil `clearSession()`, bukan reset lengkap dari `logout-reset.ts`. Keranjang, outlet, draft, dan QR aktif milik akun lama tetap tersimpan.
- **Keamanan CI (di luar materi)** `.github/workflows/eas-update.yml:21`: `head_commit.message` disisipkan langsung ke perintah shell di job yang memegang `EXPO_TOKEN`, sehingga terbuka celah injeksi skrip.
- Tidak ditemukan Bottom Tabs, `presentation: "modal"`, ErrorBoundary/Sentry, maupun `serverTimestamp`/`limit()` (Firestore memakai `Date.now()`).
- `Linking.openSettings()` ada untuk kamera, tapi tidak untuk lokasi.
- `app.json`: package `id.co.bni.wondrmerchant.dev`, version 0.1.11.
- `refreshing={false}` ada di 10 tempat.

## Gap prioritas (gabungan)

1. **Bug B**: data akun lama tersisa setelah sesi ditolak (MASVS/privasi).
2. **Bug A**: query settlement di Beranda galat di tab default.
3. **Privasi lokasi dan UU PDP**: koordinat dikirim ke Photon/OSM tanpa pemberitahuan. Tidak ada Privacy Policy, tautan hapus akun, kontak DPO, atau dokumen S&K yang ditautkan di checkbox persetujuan (S5 #7,#10; S7 #76-78).
4. **Bottom Tabs tidak ada**: menyentuh rubrik Alur 25% (S3 #54, S8 #89).
5. **Privacy guard AppState + `useUiStore` (mask saldo global)**: saldo tetap tampil di App Switcher, dan mask hanya ada di Beranda (S1 #17-18, S4 #65).
6. **Modal route dan Slide-to-Confirm (Reanimated shared value)** belum ada. Bayar tunai dan refund masih memakai tombol biasa (S3 #50,#57).
7. **Rilis**: package `.dev`, env `production` tidak eksplisit, `expo-dev-client` tidak ada, tanpa expo-doctor/test gate sebelum build/OTA, tanpa crash reporting (S7 #64,#68,#69,#71,#73).
8. **Firestore**: belum ada `limit()` dan `serverTimestamp()`, dan validasi belum ditegakkan di service (S6 #37,#38,#44).
9. **Izin lokasi**: tanpa kartu edukasi sebelum dialog dan tanpa `openSettings` saat izin diblokir (S5 #13,#15; bobot 20% Lab 5).
10. **Query belum maksimal**: `useMutation` hanya di 1 hook (14 file menulis secara manual), `isPending`/`isRefetching` tidak dipakai, `refreshing={false}` di 10 tempat, Beranda tanpa loading state, server state disalin ke Zustand, dan polling manual (S4 #64,#80-82).
11. **Ergonomi Sesi 2**: banyak target sentuh < 48dp, tidak ada `android_ripple`, feedback `pressed` hanya di ±23 dari 58 file, keyboard tidak terlindungi di sheet Android/iPhone, ±281 style inline, hex hardcoded di ±15 file, `.map()` untuk daftar yang bisa panjang (7 layar), fokus antar input hanya di 1 form, carousel promo tidak ada.
12. **Test**: `userEvent` tidak dipakai (semua `fireEvent`), tombol sembunyikan saldo belum dites, script `test:watch` tidak ada, paket jest masih di `dependencies`.

## Tidak bisa diverifikasi statis

Hasil test, lint, typecheck, dan doctor. Backend live dan `/auth/firebase-token`. Status deploy Rules dan region Firestore. Variabel environment EAS. Ukuran payload SecureStore (2 token + profil dalam 1 key, materi membatasi < 2 KB). Manifest final, targetSdk, signing. Perilaku di perangkat: keyboard, back, GPS deny, RedBox, dan screen reader.

---

## Lampiran A: Sesi 1–4

### Sesi 1
| No | Hlm | Item | St | Bukti | Kurang |
|---|---|---|---|---|---|
|1|4,9|Node 22+, Expo Go/emulator|✅|`.github/workflows/pull-request.yml:17`|AUD-21/26 (branch): `engines` Node 22, README `adb reverse`/`10.0.2.2`/`--tunnel`|
|2|7|New Architecture, SDK terbaru|✅|SDK 58, RN 0.88|-|
|3|8,10|`npx expo install`|✅|versi `~58.x` selaras, android/ios di-gitignore|-|
|4|11|Anatomi proyek|✅|expo-router/entry, services/lib/theme|-|
|5|12|Metro, Fast Refresh|➖|proses dev|-|
|6|14|Primitif native, tanpa tag HTML|✅|HTML hanya di struk/peta|-|
|7|15|SafeAreaProvider sekali + SafeAreaView|✅|`src/app/_layout.tsx:91`, `screen.tsx:81`|-|
|8|15|StatusBar sesuai latar|✅|`_layout.tsx:92`, `login.tsx:108`|kontras perlu uji perangkat|
|9|16|TextInput controlled|✅|`login.tsx:153-181`|-|
|10|16|Pressable `({pressed})`|🟡|123 Pressable/58 file, `pressed` ±23 file|mayoritas tanpa feedback|
|11|16|disabled + spinner anti klik ganda|✅|`login.tsx:43,195`|pola lock manual diulang|
|12|14,23|keyboardType, secureTextEntry|✅|`text-field.tsx:48`|-|
|13|14,22|Image berukuran|✅|`product-photos.tsx:23`|-|
|14|14,21|numberOfLines|✅|`payment-row.tsx:34-38`|-|
|15|23|Boolean eksplisit di JSX|✅|`kasir/index.tsx:229`|-|
|16|18|Cleanup listener/timer|✅|query-lifecycle, voice-feed, push|tidak ada pelanggaran|
|17|18-20,26|AppState privacy guard|🟡|AppState tidak dipakai untuk mask|AUD-07: overlay saat inactive/background; recents Android butuh FLAG_SECURE|
|18|26|Toggle saldo `Rp ••••`|✅|`home.tsx:38,112`|AUD-06: satu preferensi di semua layar nominal|
|19|24|Data sintetis|✅|`src/mocks/*`|NIK dummy `fixtures.ts:12` perlu dicek|
|20|24|Tidak mengabaikan warning|🟡|5 `eslint-disable`|lihat bug A|

### Sesi 2
| No | Hlm | Item | St | Bukti | Kurang |
|---|---|---|---|---|---|
|21|4,24|Touch target 48dp|✅|44 di 35 file; 30/32/36/38dp di list, home, button, segmented|AUD-27 (branch): primitif bersama ≥48dp lewat `hitSlop`; belum diuji di perangkat|
|22|4|Margin tepi 16–20|✅|`screen.tsx:143`|-|
|23|6|StyleSheet.create|✅|hampir semua file|AUD-29 (branch): style statis di StyleSheet (`.web.tsx` dikecualikan)|
|24|7|Column-first, style array|✅|`home.tsx:396-442`|-|
|25|8-9|Flexbox, gap|✅|`home.tsx`|-|
|26|10|Token tema|✅|`theme/index.ts`|AUD-29 (branch): warna komponen jadi token; ilustrasi tetap hex; `spacing()` dihapus|
|27|11|NativeWind|➖|opsional|-|
|28|13-14|Shadow iOS+Android|✅|`theme:73-80`|3 tempat menyalin manual|
|29|14|Platform.select|✅|`transactions/[id].tsx:20`|-|
|30|13|android_ripple|🟡|0 pemakaian|AUD-27 (branch): ripple di primitif bersama, belum di semua `Pressable` layar|
|31|15|useWindowDimensions|✅|`Dimensions.get` 0|-|
|32|15|useSafeAreaInsets|✅|`checkout.tsx:195`|-|
|33|15,24|KeyboardAvoidingView|🟡|`screen.tsx:82`|`sheet.tsx:33` hanya iPad; sheet berinput tidak terlindungi|
|34|18|Atomic Design, props/aksi|🟡|`components/ui/*`|layar gemuk 300–450 baris|
|35|19|BalanceCard presentasional|✅|SummaryCard|-|
|36|19|Masking rekening|✅|`home.tsx:374-376`|-|
|37|20|TransactionItem|✅|`payment-row.tsx`|-|
|38|21,24|FlatList untuk daftar panjang|✅|transaksi, notif, produk, kasir|AUD-30 (branch): `Screen list` memakai FlatList|
|39|21|Tidak nest FlatList|✅|`scroll={false}`|AUD-30 (branch): hack `data={[0]}` dihapus|
|40|21-22|keyExtractor/Header/Empty|✅|`transactions/index.tsx:168-185`|-|
|41|22-26|Carousel promo horizontal|❌|tidak ada di Beranda|-|
|42|23|Aksi cepat above the fold|🟡|`home.tsx:190-224`|pintasan hanya saat POS aktif|
|43|26-27|Lab 15+ transaksi|✅|`transactions/index.tsx`|-|

### Sesi 3
| No | Hlm | Item | St | Bukti | Kurang |
|---|---|---|---|---|---|
|44|6-7|useRef fokus + `returnKeyType="next"`|✅|`change-password.tsx:93-121`|AUD-31 (branch): `useFocusChain` di 8 form; keyboard angka iOS tanpa tombol return|
|45|7|scrollToOffset scroll-to-top|❌|0|-|
|46|6|useCallback|✅|+ React Compiler|-|
|47|8-9|GestureHandlerRootView|✅|`_layout.tsx:89`|-|
|48|9|Gesture pan|✅|`in-app-banner.tsx:84-99`, swipe-to-delete|-|
|49|9|Double tap|❌|0|cocok untuk menyembunyikan nominal|
|50|10|Slide-to-Confirm (useSharedValue)|✅|0|AUD-15 (branch): `SlideToConfirm` untuk bayar tunai dan refund; belum diuji di perangkat|
|51|8-10|Reanimated|🟡|hanya animasi layout login|splash dan banner masih Animated RN|
|52|12-14|Native Stack|✅|Expo Router|-|
|53|14|Header native|🟡|semua `headerShown:false`|header custom|
|54|15,18|Bottom Tabs 3–5|❌|0|gap navigasi terbesar|
|55|19|Params hanya ID|✅|`transactions/[id].tsx:33`|-|
|56|19|goBack/back Android|✅|`screen.tsx:65`|-|
|57|20|Modal route|❌|`presentation` 0|pakai RN `<Modal>`|
|58|21|useFocusEffect refresh|✅|`home.tsx:65`|flag `focusedBefore` diulang|
|59|22|Expo Router|✅|`src/app`|-|
|60|26|Profil + Logout|✅|`account.tsx:44`|-|
|61|26|Daftar dengan filter → detail|✅|`transactions/index.tsx`|-|
|62|30|Larangan navigator|✅|-|-|

### Sesi 4
| No | Hlm | Item | St | Bukti | Kurang |
|---|---|---|---|---|---|
|63|4|useState lokal|✅|`login.tsx:25-31`|-|
|64|4,23|Server state di Query|🟡|-|`application` di onboarding-store; merchant-status, posActive disalin; polling manual `status.tsx:83-120`, `kasir/order/[id].tsx:82-100`|
|65|6|useUiStore|✅|0|AUD-06: `ui-store.ts`|
|66|6|Atomic selector|✅|mayoritas|AUD-19 (branch): `useShallow`/selector atomik|
|67|6-7|Zustand + Immer|✅|session, cart, dll.|-|
|68|7|persist + SecureStore + partialize|✅|`session-store.ts:42-76`|-|
|69|8|HydrationGate|✅|`hydration-gate.tsx`|-|
|70|20|Secure adapter|✅|`session-storage.ts`|-|
|71|18-19|Token tidak di AsyncStorage|✅|-|AUD-09: alamat/koordinat/rekening tidak disimpan|
|72|19|Payload SecureStore < 2 KB|✅|`session-storage.ts:62`|AUD-09: di atas 2 KB hanya refresh token|
|73|11|QueryClientProvider|✅|`_layout.tsx:90`|-|
|74|11|onlineManager/focusManager|✅|`query-lifecycle.ts`|-|
|75|11|staleTime 30–60s, retry 2|🟡|`query-client.ts:16`|retry false, stale 15s; useApiQuery 0|
|76|12|apiClient Bearer + 401|✅|`http.ts`, `session-store.ts:135-192`|-|
|77|13|URL API dari env|✅|`.env.example:3`|-|
|78|14|useQuery|✅|-|key factory hanya 5, lainnya literal|
|79|14|queryKey/queryFn benar|✅|bug A; `reopen()` di queryFn `kasir/order/[id].tsx:53`|AUD-18/19 (branch): `queryKeys`; `reopen()` lewat mutation|
|80|14|4 state UI|✅|-|AUD-04: loading muat pertama|
|81|14|RefreshControl + isRefetching|✅|-|AUD-04: indikator mengikuti refetch|
|82|15|useMutation + isPending|✅|`use-mutations.ts:19`|AUD-17 (branch): `useSubmit` di atas `useMutation`|
|83|15|invalidateQueries|✅|`query-client.ts:35-49`|-|
|84|21|Conditional navigator|✅|Redirect per layout|rawan terlewat di route baru|
|85|21,23|Logout/401 → clear|✅|`logout-reset.ts`|AUD-02: restore ditolak = reset penuh|
|86|23|Tanpa log PII/rahasia|✅|`console.` 0|-|
|87|25|Consent UU PDP|🟡|`onboarding/review.tsx`|tanpa dokumen tertaut|
|88|26|Uji restart/offline|➖|manual|-|

## Lampiran B: Sesi 5–8

### Sesi 5 Maps
| No | Item | St | Bukti / kurang |
|---|---|---|---|
|1|Konteks cabang/ATM|➖|domain merchant|
|2|Leaflet + WebView|✅|`map-frame.tsx`, `map-document.ts` (dipin, SRI)|
|3-5|react-native-maps, Mapbox, key Google|➖|jalur A dipakai|
|6|Secret tidak di EXPO_PUBLIC/Git|✅|riwayat git tidak diperiksa|
|7|Koordinat tidak ke pihak ketiga|✅|AUD-08: pengiriman ke Photon diberitahukan|
|8|Geocoding tidak di setiap region change|✅|`location-picker.tsx:84-86`|
|9|EXPO_PUBLIC publik|✅|`.env.example`|
|10|Consent/tujuan transparan|✅|AUD-08: kartu penjelasan|
|11|Minta izin saat butuh|✅|dari tombol|
|12|Foreground saja|✅|`app.json:41-43`|
|13|Kartu edukasi sebelum izin|✅|AUD-08|
|14|Fallback saat ditolak|✅|cari/isi manual|
|15|openSettings saat diblokir|✅|AUD-08: Buka Pengaturan|
|16|Accuracy.Balanced|✅|High dipertahankan, alasan dikomentari|
|17|Hook useUserLocation|🟡|fungsi lengkap, state loading diduplikasi|
|18|Ukuran map, animate, recenter|✅|padanan WebView|
|19|showsUserLocation|❌|hanya pin tengah|
|20|Marker per kategori|➖|peluang: peta semua outlet|
|21|postMessage/onMessage|✅|payload divalidasi|
|22|useMemo HTML|✅|`map-frame.tsx:14`|
|23|Haversine|➖|-|
|24|Deep-link rute geo:/maps:|❌|opsional di detail outlet|
|25-27|Don't, lab, kuis|✅/➖|-|

### Sesi 6 Firestore
| No | Item | St | Bukti / kurang |
|---|---|---|---|
|28-29|Firestore hanya pendukung, terisolasi di service|✅|`services/note-templates.ts`|
|30|JS SDK modular|✅|`lib/firebase.ts`|
|31|Auto-ID, owner, createdAt|✅|per outletId|
|32|Env Firebase|✅|-|
|33|Region asia-southeast2|➖|cek Console|
|34-35|getApps, auth|✅|custom token backend|
|36|CRUD|✅|`note-templates.ts:83-101`|
|37|Validasi sebelum create|✅|AUD-10: divalidasi di service|
|38|serverTimestamp|✅|AUD-10; rules belum di-deploy|
|39-41|onSnapshot, cleanup, updateDoc parsial|✅|-|
|42|increment|➖|-|
|43|Konfirmasi hapus|✅|-|
|44|where + limit(25)|✅|AUD-10: `limit(25)`|
|45|orderBy + index|➖|sort di klien, ≤20 item|
|46-47|Rules auth/ownership/validasi|✅|status deploy tidak terverifikasi|
|48|Nol PII|✅|teks bebas tetap berisiko|
|49-50|State UI, kuis|✅|-|

### Sesi 7 Testing, build, rilis
| No | Item | St | Bukti / kurang |
|---|---|---|---|
|51|Quality gate|🟡|CI tanpa build/doctor/cek keamanan|
|52|DevTools, logcat|➖|-|
|53-56|URL env, no `count &&`, cleanup/401, GHRootView|✅|-|
|57|Uji perilaku|✅|±1.100 test, 0 skip/only|
|58|jest-expo|✅|paket jest di `dependencies`|
|59|test:watch|✅|AUD-21 (branch): `test:watch`|
|60|RNTL userEvent|🟡|AUD-21 (branch): dipakai di test baru saja|
|61|Test toggle saldo|✅|AUD-06|
|62|Test transfer > saldo|➖|padanan stok sudah dites|
|63|Test API gagal → retry|✅|-|
|64|package/version/ikon|🟡|package `.dev`, version 0.1.11 ≠ 1.0.0|
|65|versionCode naik|✅|autoIncrement|
|66|Izin minimal|✅|manifest final belum dicek|
|67|apk/aab|✅|`eas.json`|
|68|Profil development|🟡|`expo-dev-client` tidak terpasang|
|69|Env staging/prod|🟡|profil `production` tanpa environment|
|70|submit.production|✅|-|
|71|expo-doctor + test sebelum build|✅|AUD-05: gate di script dan CI|
|72|Track Internal → Closed → staged|❌|proses Console|
|73|Crash-free/crash reporting|🟡|AUD-22 (branch): ErrorBoundary global; crash reporting menunggu D3|
|74-75|Akun org, API 36, signing|➖/✅|belum diverifikasi|
|76|Data Safety lokasi|❌|-|
|77|Hapus akun/data|❌|-|
|78|Privacy Policy, DPO|❌|checkbox tanpa dokumen (`review.tsx:288`)|
|79|Audit SDK|➖|-|
|80|Release gate|🟡|-|
|81|Don't: localhost/keystore|✅|`http.ts` tidak memaksa HTTPS|
|82|Screenshot store|➖|-|
|83|Lab 3 bug|✅|-|
|84-85|expo export, kuis|✅/🟡|-|

### Sesi 8 Integrasi dan capstone
| No | Item | St | Bukti / kurang |
|---|---|---|---|
|86-88|URL env, ≥2 endpoint Query+Zustand, token SecureStore|✅|jalur live belum dibuktikan|
|89|Auth → Bottom Tabs → Detail/Modal|🟡|tabs/modal route tidak ada|
|90|Gesture|✅|slide-to-confirm tidak ada|
|91|Maps atau Firestore|✅|keduanya ada|
|92|loading/error/empty/refresh|✅|AUD-32 (branch): skeleton Beranda, Transaksi, Produk|
|93|Kontrak DTO + mapper|🟡|respons `as T` tanpa validasi runtime (zod hanya untuk form/geocoding)|
|94|MASVS, UU PDP, POJK|🟡|lihat gap 3|
|95|Backend|➖|-|
|96|Bearer + uji 401|✅|`store-session.test.ts`|
|97|adb reverse/10.0.2.2/tunnel di README|✅|AUD-26 (branch)|
|98-100|Fallback mock, A-01..A-05, back setelah logout|✅|-|
|101-104|RedBox, data asli, squad, presentasi|➖|-|
|105|Rubrik|🟡|lihat tabel rubrik di atas|
|106|P0: crash, kontrak, SecureStore, Rules|🟡|crash reporting, validasi DTO|
|107|P1: validasi form, a11y|✅|a11y di 76 file|
|108|P1: skeleton|✅|AUD-32 (branch)|
|109|P2: TS strict, Router, Reanimated, OTA|✅|-|
|110|Biometrik, Maestro E2E|❌|-|
|111|SSL pinning, root detection|❌|roadmap|
|112|FCM|🟡|lewat expo-notifications|
|113|CI/CD|🟡|OTA tanpa lint/test di job; injeksi `eas-update.yml:21`|
