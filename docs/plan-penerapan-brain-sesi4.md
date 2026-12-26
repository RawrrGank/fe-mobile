# Rencana penerapan materi Sesi 4 (persist, immer, SecureStore, QueryClient)

Sumber: `docs/brain-react-native-bni-odp.md` (Sesi 4) dibandingkan dengan kode. Tiap fase berdiri sendiri, punya tes, dan bisa jadi satu commit/PR.

## Fase 0 — Pengaman dasar (kecil, risiko rendah)

- `secure-storage.ts`: `secureGet` dibungkus `try/catch` → `null` saat gagal baca.
- `session-storage.ts`: `JSON.parse` di `readRefreshToken` diberi pengaman; nilai rusak dihapus lalu `null`, supaya layar "Sesi belum bisa dibuka" tidak berulang.
- Ukur ukuran draf onboarding di SecureStore (batas 2.048 byte). Bila terlampaui, kecilkan `partialize` atau tampilkan peringatan; jangan gagal diam-diam.
- Tes: `lib-secure-storage`, `lib-session-storage`.

## Fase 1 — Hidrasi (`hasHydrated`)

- Tambah `hasHydrated` + `onRehydrateStorage` di `cart-store`, `outlet-store`, `onboarding-store`, `active-qr-store`, `payment-voice-store`.
- Buat satu helper (mis. `useAllHydrated()`) dan tahan UI di `_layout.tsx` bersama `restoreSession`.
- Tes: rehydrate dari storage, gate terbuka setelah semua store siap.

## Fase 2 — Token ke `persist` + SecureStore

- Pindahkan refresh token ke store `persist(immer)` dengan `createSecureStorage`, `partialize` hanya `{ refreshToken }`.
- Pertahankan binding `apiBaseUrl` dan antrean tulis berurutan (jangan hilangkan perlindungan race saat logout).
- `session-storage.ts` menjadi tipis atau dihapus; `canRestoreSession` tetap.
- Tes: restore, rotasi token, logout menghapus, race logout vs rotasi.

## Fase 3 — Hapus util penyimpanan manual

- `cashier-outlet-code.ts` dan `welcome-seen.ts` → store `persist` + `appStorage`.
- `services/cpm-attempt.ts` → store `persist` (key per user), `partialize`, reset di logout.
- Hapus `expo-file-system`/`localStorage` manual yang tidak dipakai lagi.
- Tes: baca/tulis, reset saat logout.

## Fase 4 — Seragamkan reset saat logout

- Pilih satu pola: `useSession.subscribe` (seperti `active-qr`, `pos-store`) atau daftar reset terpusat.
- Daftarkan semua store: outlet, cart, voice, onboarding, active-qr, pos, merchant-status, cpm-attempt, banner.
- `queryClient.clear()` tetap jadi bagian wajib logout dan 401.
- Tes: satu tes yang memastikan _setiap_ store persist kembali ke awal setelah logout.

## Fase 5 — QueryClient (focus/online)

- `npx expo install @react-native-community/netinfo`.
- `onlineManager` + NetInfo, `focusManager` + `AppState` (hanya non-web).
- Tinjau `staleTime` (materi 30–60 dtk, sekarang 15 dtk), `gcTime`, dan `retry` (sengaja `false`, catat alasannya di komentar).
- Tes: pindah state AppState memicu refetch query yang basi.

## Fase 6 — Audit pengambilan data manual

- Daftarkan ±20 pemanggilan `.then`/`await service.*` di `app/` dan `components/`.
- Migrasi yang berupa _baca_ ke `useApiQuery`/`useQuery`, yang berupa _tulis_ ke `useWrite`/`useMutation` + `invalidateGroup`.
- Pastikan 4 state UI per layar: pending, error + "Coba lagi", kosong, refresh.
- Kerjakan per layar kecil (satu commit tiap grup layar).

## Fase 7 — Immer dan draf form

- `payment-voice-store`: pertimbangkan `immer` bila preferensi bertambah (tidak wajib).
- `products/form.tsx` dan `outlets/form.tsx`: pindahkan state form ke store draf `persist(immer)` (hanya mode tambah, tanpa foto), atau minimal `useReducer` + `immer`.
- Bersihkan draf setelah sukses simpan dan saat logout.
- Opsional: ingat tab login, filter `lowOnly`, mode QRIS lewat persist.

## Urutan dan catatan

- Urutan: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7. Fase 0–4 menyentuh keamanan dan paling bernilai; fase 6–7 paling besar dan bisa ditunda.
- Setelah tiap fase: `npm test`, lint, dan perbarui `docs/project-context.md` bila arsitektur berubah.
- Data sensitif (NIK, token) tetap hanya di SecureStore; AsyncStorage hanya untuk preferensi.

## Status pelaksanaan (23 Des 2026)

Fase 0–7 dikerjakan di branch `refactor/mobile-data-and-state`, dikirim lewat PR #7. Belum diuji di perangkat.

### Berbeda dari rencana

- **Percobaan CPM tidak di-reset saat logout.** ID-nya dipakai ulang agar pelanggan tidak tertagih dua kali.
- **Sesi mengikuti contoh `useAuthStore` di materi:** `persist(immer)` + `createJSONStorage(() => expoSecureAdapter)`, `partialize` hanya `token` dan `user`, `hasHydrated` + `onRehydrateStorage`, serta `HydrationGate`. `token` berisi pasangan access/refresh token. Tambahan: sesi terikat ke `apiBaseUrl`, dan refresh token tetap diperiksa ke server setiap aplikasi dibuka.
- **Store selain sesi memakai `persist.hasHydrated()` bawaan**, bukan field `hasHydrated` di state.
- **Runtime dinaikkan ke `0.1.11`** karena NetInfo native. Perlu APK baru.
- **Draf onboarding tidak dikecilkan.** Perkiraan: tipikal ±1,1 KB, isian panjang ±1,5 KB, ekstrem ±2,1 KB. Tulisan yang gagal memunculkan peringatan.
- **Data lama dipindahkan sekali:** percobaan CPM, tanda welcome, kode outlet. Token sesi lama tidak dipindahkan; pengguna masuk ulang sekali.

### Belum dikerjakan

- Feed suara pembayaran tetap memanggil service langsung: loop latar global dengan backoff dan penanganan 429, bukan pembacaan data layar.
- `useMutation` hanya dipakai pada aksi yang mengubah data ber-cache. Auth, OTP minta/kirim ulang, template catatan (langganan Firestore), dan validasi keranjang tidak dibungkus.
- Pull-to-refresh tidak ditambahkan pada formulir, layar onboarding, detail order, dan layar CPM (dua terakhir sudah punya polling atau tombol cek).
- Fase 7: bagian opsional (tab login, filter `lowOnly`, mode QRIS) dan `immer` untuk preferensi suara.

### Uji manual yang disarankan (APK baru, mode real)

1. Update di atas instalasi lama: diminta masuk sekali, welcome tidak muncul lagi, kode outlet terisi.
2. Logout, buka ulang: tetap di halaman login.
3. Mode pesawat: layar menampilkan "Coba lagi"; jaringan pulih memuat ulang.
4. Order QRIS menunggu: QR tetap tampil, lalu berubah Lunas.
5. Isi "Tambah produk", tutup paksa app, buka lagi: isian kembali.
