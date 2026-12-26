# Implementation Plan: Tindak lanjut audit materi Sesi 1–8

Sumber: [`audit-materi-sesi-1-8.md`](audit-materi-sesi-1-8.md). Penyusun: Senior PM. Status: **W1 dan W2 selesai, PR #10 (23 Des 2026), belum di-merge**. AUD-11 menunggu D2. AUD-07: cuplikan recents Android belum tertutup (butuh `FLAG_SECURE`, usul masuk W5). AUD-10: `firestore.rules` harus di-deploy sebelum app sampai ke penguji. Gelombang W1 boleh langsung dikerjakan. Tiket bertanda 🔒 menunggu keputusan di §6.

## 1. Tujuan dan ukuran keberhasilan

| Tujuan | Ukuran |
|---|---|
| Rubrik Sesi 8 tidak bocor | Alur 25% dan Test+Build 15% naik dari 🟡 ke ✅ |
| Tidak ada bug P0 saat demo | Bug A, Bug B, dan celah CI tertutup, masing-masing dengan test regresi |
| Patuh UU PDP/MASVS sesuai materi | Gap privasi lokasi, Privacy Policy, hapus akun, dan privacy guard tertutup |
| Penggunaan materi maksimal | Jumlah 🟡/❌ di audit turun ≥ 70% (butir ➖ tidak dihitung) |

Di luar cakupan: lihat §8.

## 2. Cara agent mengerjakan tiket

1. Baca `AGENTS.md`, `docs/project-context.md`, dan butir audit yang dirujuk tiket. Verifikasi baris yang disebut di source, karena nomor baris bisa bergeser.
2. Ambil tiket **sesuai urutan gelombang**. Di dalam satu gelombang, tiket tanpa dependensi boleh dikerjakan paralel. Jangan ambil tiket 🔒 sebelum keputusannya tercatat di §6.
3. Satu tiket = satu branch `fix/aud-XX-<slug>` atau `feat/aud-XX-<slug>` = satu PR. Judul PR diawali `AUD-XX`.
4. Sebelum memakai API Expo atau React Native, cek docs Expo SDK 58 (aturan `AGENTS.md`). Pasang paket dengan `npx expo install`.
5. Selesai jika memenuhi **Definition of Done** di §7, lalu ubah status tiket di tabel §4 menjadi ✅ dan cantumkan nomor PR.
6. Tiket bertanda **APK** tidak di-build sendiri. Catat di PR bahwa APK perlu dibuild ulang (`bash scripts/eas-build.sh`), lalu biarkan user yang menjalankannya.

Legenda kolom: **Est** S ≤ ½ hari, M 1–2 hari, L 3–5 hari · **Rilis** OTA / APK / – (tidak menyentuh app) · **Tema** Stabilitas, Privasi, Navigasi, Data, Rilis, Polish.

## 3. Ringkasan gelombang

| Gelombang | Tujuan | Tiket | Syarat mulai |
|---|---|---|---|
| **W1 Hotfix** | Bug P0 hilang, CI aman | AUD-01 – 05 | Langsung |
| **W2 Kepatuhan** | Privasi sesuai materi | AUD-06 – 11 | W1 selesai |
| **W3 Alur** | Rubrik Alur 25% ✅ | AUD-12 – 16 | D1 diputuskan |
| **W4 Data layer** | Sesi 4 maksimal | AUD-17 – 21 | W1 selesai. Boleh paralel dengan W3 |
| **W5 Rilis APK** | Satu build untuk semua perubahan native | AUD-22 – 26 | W1–W4 selesai, D3 dan D4 diputuskan |
| **W6 Polish** | UI Sesi 2 | AUD-27 – 33 | Sisa waktu. Dipotong duluan jika mepet |

Jalur kritis: **AUD-12 → AUD-13** (alur demo), lalu **AUD-23** (APK final).

## 4. Backlog

### W1: Hotfix

| ID | Tema | Tiket | Est | Rilis | Dep | File utama | Acceptance criteria | Status |
|---|---|---|---|---|---|---|---|---|
| AUD-01 | Stabilitas | Bug A: query settlement Beranda | S | OTA | – | `src/app/(main)/home.tsx` (sekitar `loadSettlements`), `src/hooks/use-api-query.ts` | Query memakai `enabled: tab === "set"` dan queryFn tidak pernah mengembalikan `undefined`. Tab Transaksi tidak memicu galat. Ada test regresi | ✅ #10 |
| AUD-02 | Stabilitas | Bug B: restore yang ditolak menjalankan reset penuh | S | OTA | – | `src/store/session-store.ts` (cabang akun nonaktif dan `sessionRejected`), `src/store/logout-reset.ts` | Kedua cabang memakai jalur reset `logout-reset.ts` (keranjang, outlet, draft, QR aktif, draft SecureStore, `queryClient.clear`). Test memastikan setiap store kembali ke awal setelah restore ditolak | ✅ #10 |
| AUD-03 | Stabilitas | Celah injeksi skrip di workflow OTA | S | – | – | `.github/workflows/eas-update.yml` | `head_commit.message` dilewatkan lewat `env:` dan dipakai sebagai `"$MSG"`. Job menjalankan lint, typecheck, dan test sebelum `eas update` | ✅ #10 |
| AUD-04 | Data | Refresh UX yang jujur | S | OTA | – | 10 tempat `refreshing={false}` (`grep -rn "refreshing={false}" src`), `home.tsx` | Indikator refresh mengikuti state refetch, bukan hardcoded `false`. Beranda menampilkan loading pada muat pertama, bukan teks kosong | ✅ #10 |
| AUD-05 | Rilis | Gate sebelum build | S | – | – | `scripts/eas-build.sh`, `.github/workflows/pull-request.yml` | `npx expo-doctor`, lint, typecheck, dan test dijalankan, lalu skrip berhenti jika ada yang gagal | ✅ #10 |

### W2: Kepatuhan

| ID | Tema | Tiket | Est | Rilis | Dep | File utama | Acceptance criteria | Status |
|---|---|---|---|---|---|---|---|---|
| AUD-06 | Privasi | `useUiStore` dan mask nominal global | M | OTA | – | `src/store/` (store baru), `home.tsx`, layar Riwayat, Settlement, Kasir, Laporan | Store berisi `balanceVisible` yang dipersist di AsyncStorage dengan selector atomik. Satu toggle berlaku di semua layar nominal. Test untuk tombol sembunyikan saldo di Beranda | ✅ #10 |
| AUD-07 | Privasi | Privacy guard AppState | M | OTA | AUD-06 | `src/app/_layout.tsx` atau komponen guard baru | Saat AppState `inactive`/`background`, nominal ditutup overlay sehingga App Switcher tidak menampilkan saldo. Ada test dengan mock AppState | ✅ #10 |
| AUD-08 | Privasi | Transparansi izin lokasi | S | OTA | – | `src/components/onboarding/location-picker/location-picker.tsx`, `src/app/onboarding/address.tsx`, `src/lib/device-location.ts` | Kartu edukasi muncul sebelum dialog izin dan menyebut pengiriman ke Photon/OSM. Tombol `Linking.openSettings()` muncul saat izin diblokir (ikuti pola kamera di `photo-card.tsx`). Pilihan `Accuracy` diberi komentar alasan | ✅ #10 |
| AUD-09 | Privasi | Data sensitif di AsyncStorage dan ukuran SecureStore | S | OTA | – | `src/store/form-draft-store.ts`, `src/lib/session-storage.ts` | Alamat, koordinat, dan accountId di draft dipindah ke SecureStore atau dipangkas. Payload sesi diukur dan diberi guard < 2 KB dengan pesan saat gagal | ✅ #10 |
| AUD-10 | Data | Firestore sesuai materi | S | OTA + deploy rules | – | `src/services/note-templates.ts`, `firestore.rules` | `serverTimestamp()` dan aturan tipe di rules diubah bersamaan (rules sementara menerima keduanya). Ada `limit()` di query. Validasi dan batas template ditegakkan di service. Test service diperbarui | ✅ #10 |
| AUD-11 🔒D2 | Privasi | Privacy Policy dan S&K tertaut | S | OTA | D2 | `src/app/onboarding/review.tsx`, `revision.tsx`, `(auth)/login.tsx`, `(main)/account.tsx`, config | URL dibaca dari config. Ditautkan di checkbox persetujuan, Login, dan Akun. TODO di `review.tsx` dihapus | ☐ |

### W3: Alur

| ID | Tema | Tiket | Est | Rilis | Dep | File utama | Acceptance criteria | Status |
|---|---|---|---|---|---|---|---|---|
| AUD-12 🔒D1 | Navigasi | Desain Bottom Tabs OWNER | M | – | D1 | kanvas desain, `docs/ux-redesign/` | Kanvas memuat struktur tab sesuai D1, ikon outline→filled, perilaku FAB QRIS, dan perilaku back. Disetujui user | ☐ |
| AUD-13 | Navigasi | Implementasi Bottom Tabs | L | OTA | AUD-12 | `src/app/(main)/_layout.tsx` (grup tab baru), route yang dipindah | Memakai Expo Router `Tabs` atau `NativeTabs` (cek docs SDK 58). Detail tetap di Stack. Guard OWNER dan deep link notifikasi tetap jalan. Back Android sesuai materi. Test navigasi diperbarui. `project-context.md` diperbarui | ☐ |
| AUD-14 | Navigasi | Modal route | M | OTA | AUD-13 | `src/components/ui/organisms/sheet.tsx`, `kasir/order/[id].tsx`, `checkout.tsx` | Minimal 1–2 sheet (mis. alasan refund, pilih outlet) dipindah ke route `presentation: "modal"` dengan swipe-down di iOS | ☐ |
| AUD-15 | Navigasi | Slide-to-Confirm | M | OTA | – | komponen baru di `src/components/ui/molecules/`, `kasir/checkout.tsx`, `kasir/order/[id].tsx` | Dibuat dengan Reanimated (`useSharedValue`, `useAnimatedStyle`, `scheduleOnRN`) dan Gesture v3. Ada label aksesibilitas dan fallback tombol saat screen reader aktif. Dipakai di Bayar tunai dan Refund. Ada test komponen | ✅ branch feat/audit-w4-w6 |
| AUD-16 | Navigasi | Gesture kecil | S | OTA | AUD-06, AUD-13 | layar nominal, tab | Double tap untuk menyembunyikan nominal (memakai `useUiStore`). Tap tab aktif untuk scroll-to-top dengan `scrollToOffset` | ☐ |

### W4: Data layer

| ID | Tema | Tiket | Est | Rilis | Dep | File utama | Acceptance criteria | Status |
|---|---|---|---|---|---|---|---|---|
| AUD-17 | Data | `useMutation` di semua penulisan | L | OTA | – | `src/hooks/use-mutations.ts`, 14 file (login, forgot-password, register/{account,password,otp}, change-password, onboarding/{photos,review,revision,status}, use-application-draft, outlets/form, outlet-otp, kasir/templates) | Migrasi bertahap, satu PR per kelompok: auth → onboarding → outlet → templates. `isPending` menggantikan state `busy` dan ref lock manual. Test yang ada tetap hijau | ✅ branch feat/audit-w4-w6 |
| AUD-18 | Data | Server state keluar dari Zustand | M | OTA | – | `onboarding-store.ts` (`application`), `merchant-status-store`, `pos-store.ts`, `onboarding/status.tsx`, `kasir/order/[id].tsx` | Data server dibaca langsung dari query. Polling manual diganti `refetchInterval`. Operasi tulis (`reopen()`) dikeluarkan dari queryFn | ✅ branch feat/audit-w4-w6 |
| AUD-19 | Data | Query key factory, selector, dan defaults | S | OTA | – | `src/lib/query-client.ts`, 7 file yang subscribe ke seluruh store | Semua key literal dipindah ke factory. Selector dibuat atomik. Keputusan `retry` untuk GET dan `staleTime` didokumentasikan di `project-context.md` | ✅ branch feat/audit-w4-w6 |
| AUD-20 | Data | Validasi DTO runtime | M | OTA | – | adapter real di `src/services/` (auth, payments, settlements) | Respons endpoint inti divalidasi dengan Zod, bukan `as T`. Ada test kasus respons rusak | ✅ branch feat/audit-w4-w6 |
| AUD-21 | Rilis | Kebersihan test | M | – | – | `package.json`, test baru | Paket jest dipindah ke devDependencies, ada script `test:watch`, dan test interaksi baru memakai `userEvent` (bertahap, bukan rewrite massal) | ✅ branch feat/audit-w4-w6 |

### W5: Rilis APK

Seluruh gelombang ini dirilis dalam **satu** build APK.

| ID | Tema | Tiket | Est | Rilis | Dep | File utama | Acceptance criteria | Status |
|---|---|---|---|---|---|---|---|---|
| AUD-22 | Stabilitas | ErrorBoundary global | S | OTA | – | `src/app/_layout.tsx` | Ada error boundary dengan layar "Coba lagi". Tidak ada PII di log | ✅ branch feat/audit-w4-w6 |
| AUD-23 🔒D4 | Rilis | Konfigurasi rilis | S | **APK** | D4 | `app.json`, `eas.json`, `package.json` | Package sesuai D4, `version` diselaraskan, profil `production` memakai `environment` eksplisit, `expo-dev-client` dipasang untuk profil development | ☐ |
| AUD-24 🔒D3 | Stabilitas | Crash reporting | M | APK jika memakai SDK native | D3, AUD-22 | sesuai D3 | Crash terkirim tanpa PII dan ada cara uji manual | ☐ |
| AUD-25 | Privasi | Hapus akun / permintaan hapus data | M | OTA | backend, D2 | `(main)/account.tsx` (tab Keamanan) | Menu membuka alur permintaan hapus (endpoint atau tautan web) dan menampilkan kontak DPO | ☐ |
| AUD-26 | Rilis | README onboarding dev | S | – | – | `README.md`, `package.json` | Ada panduan `adb reverse`, `10.0.2.2`, `--tunnel`, dan `engines` Node 22. Perintah `reset-project` yang tidak ada dihapus | ✅ branch feat/audit-w4-w6 |

### W6: Polish

| ID | Tema | Tiket | Est | Rilis | Dep | File utama | Acceptance criteria | Status |
|---|---|---|---|---|---|---|---|---|
| AUD-27 | Polish | Touch target dan feedback tekan | M | OTA | – | primitif Pressable bersama, `button.tsx`, `segmented.tsx`, `list.tsx`, `home.tsx` | Semua target ≥ 48dp, atau 44 + `hitSlop`. `android_ripple` dan style `pressed` dipasang di primitif bersama | ✅ branch feat/audit-w4-w6 |
| AUD-28 | Polish | Keyboard di sheet | S | OTA | – | `src/components/ui/organisms/sheet.tsx` | Input di sheet terlindungi keyboard di iPhone dan Android, bukan hanya iPad | ✅ branch feat/audit-w4-w6 |
| AUD-29 | Polish | Token tema | M | OTA | – | `src/theme/index.ts`, ±15 file berisi hex | Hex non-ilustrasi diganti token. `spacing()` dipakai atau dihapus. Style inline yang statis dipindah ke `StyleSheet` | ✅ branch feat/audit-w4-w6 |
| AUD-30 | Polish | Daftar panjang memakai FlatList | M | OTA | – | outlets/index, outlets/[id], cashiers/index, cashiers/[id], stock-history, settlements/[id], categories, `kasir/index.tsx` | `.map()` untuk daftar yang bisa tumbuh diganti FlatList. Hack `data={[0]}` dihapus | ✅ branch feat/audit-w4-w6 |
| AUD-31 | Polish | Fokus antar input | S | OTA | – | login, forgot-password, register/account, register/password, onboarding/address, business-info, outlets/form, products/form | Ada `returnKeyType="next"` dan pindah fokus dengan `useRef` di 8 form | ✅ branch feat/audit-w4-w6 |
| AUD-32 | Polish | Skeleton loading | M | OTA | AUD-04 | Beranda, Transaksi, Produk | Skeleton menggantikan spinner atau teks kosong pada muat pertama | ✅ branch feat/audit-w4-w6 |
| AUD-33 🔒D5 | Polish | Carousel info Beranda | M | OTA | D5 | `home.tsx` | Konten sintetis atau edukasi merchant, adaptif lebar layar | ☐ |

## 5. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Bottom Tabs merombak navigasi dan deep link | Regresi alur notifikasi dan guard | Test navigasi dulu, uji manual daftar deep link di `project-context.md` |
| Ganti package memutus OTA ke APK lama | Penguji harus install ulang | Dikumpulkan di W5 dan diumumkan ke penguji |
| Migrasi `useMutation` menyentuh banyak layar | Regresi form | Bertahap per kelompok, test yang ada jadi jaring pengaman |
| Rules Firestore berubah | Klien lama ditolak | Rules sementara menerima format lama dan baru |
| AUD-11/25 bergantung pada legal dan backend | Tertunda | UI disiapkan dengan URL dari config |

## 6. Keputusan

| # | Keputusan | Rekomendasi PM | Status |
|---|---|---|---|
| D1 | Struktur Bottom Tabs OWNER | 4 tab (Beranda, Transaksi, Laporan, Akun) dengan FAB QRIS dipertahankan | ⏳ |
| D2 | Sumber Privacy Policy dan S&K | URL web lewat config | ⏳ |
| D3 | Crash reporting | ErrorBoundary dulu, SDK native di W5 jika kuota ada | ⏳ |
| D4 | Package ID final | Hapus `.dev` jika app akan diunggah ke Play | ⏳ |
| D5 | Carousel Beranda | Lewati kecuali waktu tersisa | ⏳ |
| D6 | Tanggal demo capstone | Diperlukan untuk memotong W4–W6 | ⏳ |

## 7. Definition of Done per tiket

- Acceptance criteria terpenuhi dan perilaku baru punya test.
- `npm run lint`, `npm run typecheck`, dan `npm test` hijau.
- Status butir terkait di `audit-materi-sesi-1-8.md` diperbarui.
- `docs/project-context.md` diperbarui jika perilaku atau arsitektur berubah.
- Status tiket di §4 diubah ke ✅ disertai nomor PR. Tiket APK dicatat di PR.

## 8. Di luar cakupan (roadmap)

SSL pinning, root/jailbreak detection, biometrik/passkey, Maestro E2E, `@react-native-firebase`, DTO dari OpenAPI, Play track Internal → Closed → staged, Data Safety form, store listing.
