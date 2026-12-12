# Distribusi testing (APK + auto update)

Panduan membagikan app ke banyak HP Android untuk testing tanpa Expo Go, dengan update otomatis untuk perubahan JavaScript.

## Ringkasan

- **APK** dibuild sekali dengan EAS Build (profile `preview`), lalu dibagikan lewat link/QR.
- **Update OTA** dikirim dengan EAS Update ke channel `preview`. Penguji cukup menutup lalu membuka ulang app.
- Update OTA hanya untuk perubahan JS/TS, styling, mock data, dan aset. Perubahan native butuh APK baru.

## Setup awal (sekali)

```bash
bash scripts/eas-setup.sh
```

Script menjalankan berurutan: install `eas-cli`, `eas login` (jika belum login), `eas init` (membuat `projectId` di `app.json`), `eas update:configure` (menambah `updates.url`), lalu `eas build -p android --profile preview`.

Setelah build selesai, bagikan link/QR APK dari expo.dev ke penguji.

## Update harian

Manual:

```bash
eas update --channel preview --message "pesan perubahan"
```

Otomatis lewat GitHub Actions (`.github/workflows/eas-update.yml`): setiap push ke `main` menjalankan `eas update --channel preview`.

Agar workflow jalan:

1. Buat token di expo.dev → Account Settings → Access Tokens.
2. Simpan sebagai GitHub secret `EXPO_TOKEN` (Repo → Settings → Secrets and variables → Actions).

## Kapan perlu build APK baru

- Menambah/menghapus library native (mis. `expo-camera`)
- Mengubah `app.json` yang bersifat native: permission, icon, splash, package name
- Upgrade versi Expo SDK
- Menaikkan `version` di `app.json`

`runtimeVersion` memakai policy `appVersion`, jadi update OTA hanya diterima APK dengan `version` yang sama. Kalau `version` dinaikkan, penguji harus install APK baru.

## Catatan

- Update tidak otomatis saat `git push` kecuali GitHub Actions di atas aktif; tanpa itu jalankan `eas update` manual.
- Update diunduh saat app dibuka dan biasanya aktif di pembukaan berikutnya.
- `.env` ada di `.gitignore`. Nilai env untuk build disetel di `eas.json` (profile `preview`) dan di workflow. Saat backend siap, ubah `EXPO_PUBLIC_USE_MOCK` dan tambahkan `EXPO_PUBLIC_API_BASE_URL`.
- iOS butuh Apple Developer account/TestFlight; panduan ini hanya untuk Android.
- Alternatif cepat tanpa build: `npx expo start --tunnel` (laptop harus tetap menyala) atau EAS Update dibuka lewat Expo Go (hanya jika tanpa native module custom).
