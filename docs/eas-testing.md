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
bash scripts/eas-update.sh preview "pesan perubahan"   # atau staging / production
```

Jangan memanggil `eas update` langsung: perintah itu tidak membaca `env` di `eas.json`. Skrip di atas mengisinya, sehingga OTA memakai mode yang sama dengan APK-nya.

Otomatis lewat GitHub Actions (`.github/workflows/eas-update.yml`): setiap push ke `main` menjalankan lint, typecheck, dan test, lalu `scripts/eas-update.sh` untuk channel `preview`, `staging`, dan `production` bila semuanya lolos. Setiap merge ke `main` langsung sampai ke APK production dengan `version` yang sama. Setelah merge, pastikan **EAS Update (preview + staging + production)** di tab Actions hijau; bila gagal, periksa channel mana yang belum terkirim. Flag baru cukup ditambahkan pada `env` profile terkait di `eas.json`.

Agar workflow jalan:

1. Buat token di expo.dev → Account Settings → Access Tokens.
2. Simpan sebagai GitHub secret `EXPO_TOKEN` (Repo → Settings → Secrets and variables → Actions).

## APK production

APK production dipasang langsung dari link/QR EAS (bukan Play Store). Buat lewat GitHub: tab Actions > **EAS Build APK production** > **Run workflow** pada `main`, atau `bash scripts/eas-deploy.sh production`. Backend-nya saat ini sama dengan staging.

## Kapan perlu build APK baru

`bash scripts/eas-build.sh` menjalankan `expo-doctor`, lint, typecheck, dan test lebih dulu, dan berhenti sebelum build bila ada yang gagal.

`bash scripts/eas-deploy.sh` membangun APK dari `origin/main` terbaru lewat worktree sementara, sehingga branch dan perubahan lokal tidak tersentuh. Default profile-nya `staging` (API real); gunakan `bash scripts/eas-deploy.sh preview` untuk APK mock. Skrip ini hanya membuat APK, tidak mengirim OTA atau men-deploy backend.

- Menambah/menghapus library native (mis. `expo-camera`)
- Memperbarui versi React Native atau library native yang sudah dipakai
- Mengubah `app.json` yang bersifat native: permission, icon, splash, package name
- Upgrade versi Expo SDK
- Menaikkan `version` di `app.json`

`runtimeVersion` memakai policy `appVersion`, jadi update OTA hanya diterima APK dengan `version` yang sama. Kalau `version` dinaikkan, penguji harus install APK baru.

Runtime `0.1.10` menambahkan Expo Camera untuk QRIS CPM dan Expo Crypto untuk ID percobaan. Buat APK baru dengan `bash scripts/eas-build.sh` untuk demo atau `bash scripts/eas-build.sh staging` untuk API real. Penguji perlu memasang APK runtime `0.1.10` agar kamera dan OTA runtime ini tersedia.

Runtime `0.1.11` menambahkan `@react-native-community/netinfo` agar data dimuat ulang saat jaringan pulih. Buat APK baru dengan `bash scripts/eas-build.sh` (atau `bash scripts/eas-build.sh staging`) dan minta penguji memasangnya; APK `0.1.10` tidak menerima OTA runtime ini.

Runtime `0.1.12` menambahkan Expo LocalAuthentication untuk kunci aplikasi pemilik. Buat APK baru dengan `bash scripts/eas-build.sh` (atau `bash scripts/eas-build.sh staging`) dan minta penguji memasangnya; APK `0.1.11` tidak menerima OTA runtime ini. Uji di HP: buat PIN setelah masuk sebagai OWNER, tinggalkan aplikasi lebih dari 30 detik, buka dengan PIN dan sidik jari, lakukan refund dan ganti rekening, masukkan PIN salah 5 kali, lalu pakai Lupa PIN. Logout biasa lalu masuk dengan akun yang sama tidak boleh meminta PIN baru. Pastikan layar PIN menutupi dialog refund yang sedang terbuka. Membuka ulang setelah aplikasi ditutup paksa perlu APK `staging`, karena mode demo tidak menyimpan sesi. Face ID tidak berjalan di Expo Go.

Runtime `0.1.13` menambahkan Sentry (modul native). Buat APK baru dengan `bash scripts/eas-build.sh` (atau `staging`) dan minta penguji memasangnya; APK `0.1.12` tidak menerima OTA runtime ini.

## Pengaman mode demo

`app.config.js` menghentikan build dan OTA `staging`/`production` jika `EXPO_PUBLIC_USE_MOCK` bukan `"false"`. Semua bundle rilis lain, termasuk `expo export`, wajib mengisi variabel itu dengan `"true"` atau `"false"`. Hanya server pengembangan yang memakai demo secara bawaan.

## Pelaporan crash (Sentry)

Sentry mati sampai DSN diisi. Setup sekali:

1. Buat project React Native di Sentry, lalu set `EXPO_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, dan `SENTRY_PROJECT` di environment EAS `preview` dan `production`.
2. Set `SENTRY_AUTH_TOKEN` sebagai variabel sensitif di EAS dan secret GitHub. Isi juga variabel GitHub `SENTRY_ORG` dan `SENTRY_PROJECT`. Tanpa token, build tetap jalan tetapi stack trace tidak terbaca.
3. Buat APK baru, picu crash uji, dan pastikan laporannya masuk.

[crash-reporting.ts](../src/lib/crash-reporting.ts) membuang identitas pengguna, URL, isi konsol, dan deret angka panjang sebelum laporan JavaScript dikirim.

## Penandatanganan OTA

Membutuhkan paket EAS Production atau Enterprise. Setup sekali:

1. `bash scripts/eas-signing-setup.sh ~/wondr-ota-keys "<nama organisasi>"`. Simpan kunci privat di password manager atau KMS, jangan di repo.
2. Isi secret GitHub `EAS_UPDATE_PRIVATE_KEY` dengan isi `private-key.pem`. Untuk OTA manual, set `EAS_UPDATE_PRIVATE_KEY_PATH`.
3. Naikkan `version` di `app.json`, commit bersama `certs/certificate.pem`, lalu buat dan bagikan APK baru.

`app.config.js` mengaktifkan verifikasi begitu sertifikat ada, dan skrip OTA menolak mengirim tanpa kunci. Rotasi kunci mengulang langkah yang sama dengan `version` baru.

## Catatan

- Update tidak otomatis saat `git push` kecuali GitHub Actions di atas aktif; tanpa itu jalankan `scripts/eas-update.sh` manual.
- Update diunduh saat app dibuka dan biasanya aktif di pembukaan berikutnya.
- `.env` diabaikan Git dan dipakai untuk pengujian lokal. Profile EAS `preview` memakai mock, sedangkan `staging` memakai API real di channel terpisah.
- iOS butuh Apple Developer account/TestFlight; panduan ini hanya untuk Android.
- Alternatif cepat tanpa build: `npx expo start --tunnel` (laptop harus tetap menyala) atau EAS Update dibuka lewat Expo Go (hanya jika tanpa native module custom).

## Uji mode real di staging

1. Pada backend staging, terapkan migrasi paket produk, catatan item checkout, dan perangkat push. Jalankan backend dengan penyedia QRIS CPM sandbox untuk transaksi sintetis.
2. Untuk template dan push, aktifkan Firestore dan Firebase Authentication. Untuk template, isi `FIREBASE_SERVICE_ACCOUNT_B64` di `.env` backend dengan JSON service account yang diubah ke base64 satu baris (cukup service account khusus tanpa role). Publikasikan aturan dari `firestore.rules` lewat `firebase deploy --only firestore:rules --project <project-staging>`. Gunakan project Firebase yang sama untuk Web SDK, service account backend, dan konfigurasi native Android.
3. Set `EXPO_PUBLIC_API_BASE_URL` dengan URL HTTPS yang berakhiran `/api/v1` di environment EAS `preview` untuk profile staging. Tambahkan `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, dan `EXPO_PUBLIC_FIREBASE_APP_ID` untuk template. Untuk push, set file `GOOGLE_SERVICES_JSON`. Profile `staging` mengaktifkan fitur paket dan catatan produk.
4. Buat dan pasang APK dengan `bash scripts/eas-build.sh staging`. Uji login dan pull-to-refresh Beranda, buka mutasi dan laporan, pilih lokasi dengan izin GPS diberikan dan ditolak, lalu logout dan verifikasi tombol Back kembali ke layar publik.
5. Dengan akun sintetis, uji tunai/QRIS dengan catatan produk, pembuatan dan refund paket, settlement Hari ini/Kemarin, dan CPM SUCCESS/FAILED/PENDING termasuk membuka ulang setelah koneksi putus.
6. Uji CRUD template dari dua perangkat di outlet yang sama dan pastikan outlet lain tidak dapat membacanya. Untuk push, uji ketuk dari foreground, background, dan cold start, lalu verifikasi logout serta pergantian akun.

## M8 dan push Android

APK dengan runtime `0.1.2` menambahkan Expo Notifications dan Expo Speech. Jalankan `bash scripts/eas-build.sh` untuk membangun ulang APK preview. Penguji perlu memasang APK baru untuk menerima OTA runtime tersebut.

Push Android memerlukan Firebase dengan package name yang sama seperti `android.package` di `app.json`. Pasang `google-services.json` sebagai file environment EAS bernama `GOOGLE_SERVICES_JSON` pada build preview. Untuk build lokal, variabel tersebut berisi path ke file. Simpan file Firebase dan kredensial pengirim di luar repo. Untuk OTA yang menargetkan APK yang sudah memuat konfigurasi Firebase, set `EXPO_PUBLIC_ANDROID_PUSH_ENABLED=true` pada environment OTA preview. Gunakan mode real dan URL staging untuk pengujian push. Profile build preview saat ini membundel mode demo secara default.

Backend memakai `POST /notifications/devices` untuk registrasi dan rotasi token dengan body JSON `{ "token": "<FCM device token>", "platform": "ANDROID" }`. `DELETE /notifications/devices` menghapus registrasi sesi aktif. Pengiriman memilih sesi yang masih aktif. Isi `EXPO_PUBLIC_PUSH_REGISTRATION_PATH` jika gateway memakai path lain.

Untuk menerima dan mengetuk push, pengirim mengirim notifikasi FCM dengan channel Android `merchant` dan data berikut sesuai tipe notifikasi:

| Field | Nilai |
| --- | --- |
| `recipientUserId` | ID OWNER dari respons login |
| `type` | Misalnya `PAYMENT_RECEIVED`, `LOW_STOCK`, atau `APPLICATION_APPROVED` |
| `notificationId` | ID notifikasi backend untuk penandaan dibaca, opsional |
| `link` | Misalnya `/payments/{id}` atau `/pos/products/{id}`, opsional |

Uji izin di perangkat Android dengan APK staging. Ketuk push saat aplikasi terbuka, di latar belakang, dan tertutup. Saat mulai dari kondisi tertutup, tujuan terbuka setelah sesi OWNER penerima pulih atau setelah OWNER penerima masuk lagi. Ulangi dengan akun lain dan pastikan tujuan tidak terbuka. Periksa juga pengiriman saat logout, rotasi token, izin ditolak, dan pemulihan koneksi. Pratinjau suara memakai mode mock, termasuk filter outlet dan pembacaan nominal saat pembayaran disimulasikan.

Runtime `0.1.3` menambahkan Expo DocumentPicker untuk memilih PDF KYC dan KYB. Buat APK preview dengan `bash scripts/eas-build.sh` dan instal APK tersebut di perangkat penguji untuk menerima OTA runtime ini.

Runtime `0.1.4` menambahkan Expo Location untuk mengisi lintang dan bujur lokasi usaha di Langkah 8. Buat APK preview dengan `bash scripts/eas-build.sh` dan pasang APK baru di perangkat penguji. Di Langkah 8, ketuk **Gunakan lokasi saat ini** dan izinkan akses lokasi untuk menguji pengisian koordinat. Ulangi dengan izin ditolak untuk memeriksa input manual.

Runtime `0.1.5` menambahkan `react-native-webview` untuk memilih titik lokasi usaha di peta pada Langkah 8 (Leaflet dan tile OpenStreetMap, butuh internet). Buat APK preview dengan `bash scripts/eas-build.sh` dan pasang APK baru di perangkat penguji. Ketuk **Pilih di peta**, geser peta, lalu ketuk **Pakai titik ini** dan pastikan koordinat terisi. Ulangi dengan izin lokasi ditolak dan dengan internet mati. Tile publik OpenStreetMap cukup untuk pengujian; sebelum produksi, pindah ke penyedia tile yang memberi jaminan layanan.

## Runtime 0.1.8 dan pemulihan sesi

Runtime `0.1.8` menambahkan Expo SecureStore. Buat APK preview dengan `bash scripts/eas-build.sh` dan minta penguji memasang APK baru. Pengujian pemulihan sesi memerlukan mode real. Gunakan profile `staging` dan set `EXPO_PUBLIC_API_BASE_URL` ke backend pengujian di environment EAS `preview`.

- Masuk sebagai OWNER atau CASHIER, paksa hentikan aplikasi dari pengaturan Android, lalu buka lagi. Selama backend menerima refresh token, akun kembali ke layar sesuai perannya.
- Coba buka saat offline, aktifkan koneksi, lalu ketuk **Coba lagi**. Uji juga ketuk **Keluar**, pencabutan sesi dari backend, dan login CASHIER di perangkat kedua. Sesi yang dicabut harus kembali ke layar masuk.

## Runtime 0.1.7 dan peta Leaflet

Android, iOS, dan web memakai Leaflet dengan tile OpenStreetMap. Android dan iOS memakai `react-native-webview`. Penguji Android perlu memasang APK runtime `0.1.7` dari `bash scripts/eas-build.sh`. Tidak diperlukan API key Google Maps. Peta dan pencarian alamat memerlukan koneksi internet. [Kebijakan tile OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)

- Pencarian dan pengisian alamat memakai Photon. Untuk pengujian ringan, aplikasi memakai endpoint demo publik. Atur `EXPO_PUBLIC_GEOCODING_URL` ke server Photon yang dikelola tim untuk trafik produksi. [Dokumentasi Photon](https://github.com/komoot/photon)
- Di tambah/ubah outlet dan onboarding Langkah 8, cari **Bandung**, pilih hasil, lalu ketuk **Pakai titik ini**. Periksa koordinat, alamat, dan pilihan kota/kabupaten. Uji ulang dengan mengetuk atau menggeser peta, memakai **Lokasi saya**, dan menolak izin. Coba juga tanpa koneksi untuk memeriksa pengisian koordinat dan alamat secara manual.
