# Analisis: kandidat Firestore CRUD

Konteks: semua data inti (auth, onboarding, pembayaran, POS, settlement) sudah di backend VPS. Firestore hanya perlu dipakai **kecil tapi nyata** untuk memenuhi syarat proyek. Prinsipnya: Firestore memegang data **sekunder, non-finansial, tidak kritis**; VPS tetap sumber kebenaran.

Status saat ini: Firebase sudah ada untuk FCM Android (`app.config.js` → `firebaseConfigured`, `google-services.json`), jadi project Firebase tinggal mengaktifkan Firestore. Belum ada paket `firebase` di `package.json`.

## Kandidat (urut rekomendasi)

| # | Fitur | Data | Create | Read | Update | Delete | Alasan / catatan |
|---|-------|------|--------|------|--------|--------|------------------|
| 1 | **Preferensi Notifikasi Pembayaran** (disarankan) | `prefs/{userId}`: `enabled`, `banner`, `speakAmount`, `outletId` | simpan pertama kali | muat saat login | ubah switch | "Reset ke default" | Gap nyata: `src/store/payment-voice-store.ts` hanya in-memory ("lasts until app reload"). Pengaturan ikut akun di semua perangkat. Satu dokumen per user, risiko rendah. |
| 2 | **Catatan pemilik / pengingat** | `notes/{noteId}`: `ownerId`, `title`, `body`, `outletId?`, `createdAt` | tambah catatan | daftar | edit | hapus | CRUD paling lengkap dan mudah didemokan (mis. "stok tepung habis", "bayar supplier"). Fitur baru, tidak menyentuh alur uang. |
| 3 | **Masukan / laporan masalah** | `feedback/{id}`: `userId`, `message`, `rating`, `screen`, `status` | kirim | riwayat milik sendiri | edit sebelum dibaca | tarik kembali | Cocok untuk pusat bantuan; tidak butuh endpoint backend baru. |
| 4 | **Produk favorit kasir** | `favorites/{userId_outletId}`: `productIds[]` | pin | grid favorit di katalog | susun ulang | unpin | Berguna di `kasir`, tapi menambah kerja UI katalog. Simpan hanya ID produk, bukan harga/stok. |
| 5 | Registri token FCM | `devices/{deviceId}`: `token`, `userId`, `platform` | saat login | – | token refresh | saat logout | Hanya masuk akal jika backend VPS ikut membaca Firestore. Kontrak NOTIF-02 masih celah backend (`docs/backend-gaps.md`), jadi jangan dipilih kecuali tim backend setuju. |

## Jangan dipindah ke Firestore

- Pembayaran, settlement, order, refund, stok, harga: konsistensi dan audit harus di VPS.
- Onboarding/KYC (NIK, KTP, selfie): data sensitif, sudah ada draft di backend.
- Sesi/refresh token: tetap SecureStore.
- `welcome-seen` dan kode outlet kasir (`src/lib/`): dibutuhkan sebelum login dan saat offline; file lokal sudah tepat.

## Rekomendasi

**Kombinasi #1 + #2.** #1 menutup celah UX yang sudah tercatat, #2 memberi CRUD lengkap yang terlihat jelas. Keduanya satu koleksi kecil per user, tidak menyentuh mock/real boundary alur uang.

## Keputusan teknis yang perlu diambil

1. **SDK**: pakai `firebase` (JS SDK) lewat `npx expo install firebase`. Tanpa kode native, sehingga sampai lewat OTA dan tidak perlu APK baru. `@react-native-firebase/firestore` butuh APK baru (lihat aturan di `AGENTS.md`). Di React Native, inisialisasi dengan `initializeFirestore(app, { experimentalForceLongPolling: true })` bila koneksi websocket bermasalah.
2. **Autentikasi ke Firestore**: login memakai JWT backend sendiri, bukan Firebase Auth. Pilihan:
   - (a) Firebase Auth anonim + field `ownerId` dari `/auth/me`. Paling cepat, tetapi rules hanya bisa membatasi per perangkat, bukan per akun.
   - (b) Backend VPS menerbitkan Firebase custom token (butuh satu endpoint baru). Rules bisa `request.auth.uid == userId`. Paling benar, tetapi butuh kerja backend.
   - Untuk capstone, (a) cukup selama data hanya preferensi dan catatan non-sensitif. Catat batasannya di dokumen.
3. **Mode mock**: ikuti pola `src/services/*` → buat `src/services/prefs.ts` (real = Firestore, mock = Map in-memory di `src/mocks/`) agar `EXPO_PUBLIC_USE_MOCK=true` tetap jalan tanpa jaringan.
4. **Rules** minimal: izinkan baca/tulis hanya jika `request.auth != null` dan `resource.data.ownerId == request.auth.uid`; tolak sisanya.
5. **Konfigurasi**: kunci Firebase web (`apiKey`, `projectId`, dst.) lewat `EXPO_PUBLIC_FIREBASE_*` di `.env`; bukan rahasia, tetapi jangan di-hardcode di fixtures.

## Langkah implementasi (bila disetujui)

1. Aktifkan Firestore di Firebase Console (mode produksi + rules di atas).
2. `npx expo install firebase`, buat `src/lib/firebase.ts`.
3. `src/services/prefs.ts` + mock; hubungkan ke `payment-voice-store` (muat saat login, tulis saat switch berubah, debounce).
4. Layar catatan (mis. `src/app/(main)/notes/`) dengan list, form, hapus.
5. Perbarui `docs/project-context.md`, jalankan `npm run lint` dan `npm run typecheck`.
