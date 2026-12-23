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
- Memperbarui versi React Native atau library native yang sudah dipakai
- Mengubah `app.json` yang bersifat native: permission, icon, splash, package name
- Upgrade versi Expo SDK
- Menaikkan `version` di `app.json`

`runtimeVersion` memakai policy `appVersion`, jadi update OTA hanya diterima APK dengan `version` yang sama. Kalau `version` dinaikkan, penguji harus install APK baru.

Runtime `0.1.9` menyelaraskan dependensi Expo SDK 58, termasuk React Native dan Worklets. Buat APK preview dengan `bash scripts/eas-build.sh` dan minta penguji memasang APK baru untuk menerima OTA runtime `0.1.9`.

## Catatan

- Update tidak otomatis saat `git push` kecuali GitHub Actions di atas aktif; tanpa itu jalankan `eas update` manual.
- Update diunduh saat app dibuka dan biasanya aktif di pembukaan berikutnya.
- `.env` ada di `.gitignore`. Nilai env untuk build disetel di `eas.json` (profile `preview`) dan di workflow. Saat backend siap, ubah `EXPO_PUBLIC_USE_MOCK` dan tambahkan `EXPO_PUBLIC_API_BASE_URL`.
- iOS butuh Apple Developer account/TestFlight; panduan ini hanya untuk Android.
- Alternatif cepat tanpa build: `npx expo start --tunnel` (laptop harus tetap menyala) atau EAS Update dibuka lewat Expo Go (hanya jika tanpa native module custom).

## M8 dan push Android

APK dengan runtime `0.1.2` menambahkan Expo Notifications dan Expo Speech. Jalankan `bash scripts/eas-build.sh` untuk membangun ulang APK preview. Penguji perlu memasang APK baru untuk menerima OTA runtime tersebut.

Push Android memerlukan Firebase dengan package name yang sama seperti `android.package` di `app.json`. Pasang `google-services.json` sebagai file environment EAS bernama `GOOGLE_SERVICES_JSON` pada build preview. Untuk build lokal, variabel tersebut berisi path ke file. Simpan file Firebase dan kredensial pengirim di luar repo. Untuk OTA yang menargetkan APK yang sudah memuat konfigurasi Firebase, set `EXPO_PUBLIC_ANDROID_PUSH_ENABLED=true` pada environment OTA preview. Gunakan mode real dan URL staging untuk pengujian push. Profile build preview saat ini membundel mode demo secara default.

Kontrak registrasi perangkat belum ada di OpenAPI. Setelah disepakati, isi `EXPO_PUBLIC_PUSH_REGISTRATION_PATH` dengan path relatif terhadap URL API. Implementasi saat ini mengusulkan POST terautentikasi dengan body JSON `{ "token": "<FCM device token>", "platform": "ANDROID" }`. Backend perlu mengaitkan token secara idempoten dengan akun penerima dan berhenti mengirim ke token akun yang sudah keluar, berganti akun, atau dicabut. Konfirmasi perilaku tersebut sebelum mengaktifkan push di lingkungan bersama.

Untuk menerima dan mengetuk push, pengirim mengirim notifikasi FCM dengan channel Android `merchant` dan data berikut sesuai tipe notifikasi:

| Field | Nilai |
| --- | --- |
| `recipientUserId` | ID OWNER dari respons login |
| `type` | Misalnya `PAYMENT_RECEIVED`, `LOW_STOCK`, atau `APPLICATION_APPROVED` |
| `notificationId` | ID notifikasi backend untuk penandaan dibaca, opsional |
| `link` | Misalnya `/payments/{id}` atau `/pos/products/{id}`, opsional |

Uji izin di perangkat Android dengan APK preview. Ketuk push saat aplikasi terbuka, di latar belakang, dan tertutup. Saat mulai dari kondisi tertutup, tujuan terbuka setelah sesi OWNER penerima pulih atau setelah OWNER penerima masuk lagi. Ulangi dengan akun lain dan pastikan tujuan tidak terbuka. Periksa juga pengiriman saat logout, rotasi token, izin ditolak, dan pemulihan koneksi. Pratinjau suara memakai mode mock, termasuk filter outlet dan pembacaan nominal saat pembayaran disimulasikan.

Runtime `0.1.3` menambahkan Expo DocumentPicker untuk memilih PDF KYC dan KYB. Buat APK preview dengan `bash scripts/eas-build.sh` dan instal APK tersebut di perangkat penguji untuk menerima OTA runtime ini.

Runtime `0.1.4` menambahkan Expo Location untuk mengisi lintang dan bujur lokasi usaha di Langkah 8. Buat APK preview dengan `bash scripts/eas-build.sh` dan pasang APK baru di perangkat penguji. Di Langkah 8, ketuk **Gunakan lokasi saat ini** dan izinkan akses lokasi untuk menguji pengisian koordinat. Ulangi dengan izin ditolak untuk memeriksa input manual.

Runtime `0.1.5` menambahkan `react-native-webview` untuk memilih titik lokasi usaha di peta pada Langkah 8 (Leaflet dan tile OpenStreetMap, butuh internet). Buat APK preview dengan `bash scripts/eas-build.sh` dan pasang APK baru di perangkat penguji. Ketuk **Pilih di peta**, geser peta, lalu ketuk **Pakai titik ini** dan pastikan koordinat terisi. Ulangi dengan izin lokasi ditolak dan dengan internet mati. Tile publik OpenStreetMap cukup untuk pengujian; sebelum produksi, pindah ke penyedia tile yang memberi jaminan layanan.

## Runtime 0.1.8 dan pemulihan sesi

Runtime `0.1.8` menambahkan Expo SecureStore. Buat APK preview dengan `bash scripts/eas-build.sh` dan minta penguji memasang APK baru. Pengujian pemulihan sesi memerlukan mode real. Ubah `EXPO_PUBLIC_USE_MOCK` menjadi `false` di profile `preview` dan set `EXPO_PUBLIC_API_BASE_URL` ke backend pengujian di environment EAS `preview`. Gunakan konfigurasi mode real dan backend yang sama saat menerbitkan OTA untuk pengujian ini.

- Masuk sebagai OWNER atau CASHIER, paksa hentikan aplikasi dari pengaturan Android, lalu buka lagi. Selama backend menerima refresh token, akun kembali ke layar sesuai perannya.
- Coba buka saat offline, aktifkan koneksi, lalu ketuk **Coba lagi**. Uji juga ketuk **Keluar**, pencabutan sesi dari backend, dan login CASHIER di perangkat kedua. Sesi yang dicabut harus kembali ke layar masuk.

## Runtime 0.1.7 dan peta Leaflet

Android, iOS, dan web memakai Leaflet dengan tile OpenStreetMap. Android dan iOS memakai `react-native-webview`. Penguji Android perlu memasang APK runtime `0.1.7` dari `bash scripts/eas-build.sh`. Tidak diperlukan API key Google Maps. Peta dan pencarian alamat memerlukan koneksi internet. [Kebijakan tile OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)

- Pencarian dan pengisian alamat memakai Photon. Untuk pengujian ringan, aplikasi memakai endpoint demo publik. Atur `EXPO_PUBLIC_GEOCODING_URL` ke server Photon yang dikelola tim untuk trafik produksi. [Dokumentasi Photon](https://github.com/komoot/photon)
- Di tambah/ubah outlet dan onboarding Langkah 8, cari **Bandung**, pilih hasil, lalu ketuk **Pakai titik ini**. Periksa koordinat, alamat, dan pilihan kota/kabupaten. Uji ulang dengan mengetuk atau menggeser peta, memakai **Lokasi saya**, dan menolak izin. Coba juga tanpa koneksi untuk memeriksa pengisian koordinat dan alamat secara manual.
