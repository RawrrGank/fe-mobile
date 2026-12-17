# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Project context

For the app overview, current flows, architecture, and API/mock boundaries, see [Project Context](docs/project-context.md). AI assistants should read it before planning changes. API contracts are documented in [the full API reference](docs/apidog/wondr-merchant-api.md) and [the Phase 2 mobile API notes](docs/phase-2-mobile-api.md).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Menjalankan emulator Android dari command line

Panduan ini memakai lokasi Android SDK bawaan di macOS dan AVD `Pixel_4_API_35` yang sudah dibuat. Untuk melihat nama AVD yang tersedia, jalankan `"$HOME/Library/Android/sdk/emulator/emulator" -list-avds`.

1. Di terminal pertama, nyalakan emulator dan tunggu sampai layar utama Android muncul. Jika emulator sudah aktif, lanjut ke langkah berikutnya.

   ```bash
   "$HOME/Library/Android/sdk/emulator/emulator" -avd Pixel_4_API_35
   ```

2. Pastikan `.env` berisi `EXPO_PUBLIC_API_BASE_URL` dengan URL backend lengkap, termasuk prefix API yang berlaku. Di terminal kedua, dari root repo, jalankan Metro dan buka aplikasi di Expo Go dengan API asli.

   ```bash
   "$HOME/Library/Android/sdk/platform-tools/adb" wait-for-device
   EXPO_PUBLIC_USE_MOCK=false npm run android
   ```

   Jika Metro masih berjalan dalam mode mock, hentikan Metro dengan **Ctrl+C** sebelum menjalankan perintah di atas.

### Menghentikan emulator

Tekan **Ctrl+C** di terminal yang menjalankan emulator. Jika terminal itu sudah tertutup atau muncul pesan `Another emulator instance is running`, lihat ID emulator aktif dan hentikan instance tersebut.

```bash
"$HOME/Library/Android/sdk/platform-tools/adb" devices
"$HOME/Library/Android/sdk/platform-tools/adb" -s emulator-5554 emu kill
```

Ganti `emulator-5554` jika daftar perangkat menampilkan ID lain. Tunggu hingga ID emulator hilang dari daftar sebelum menjalankannya kembali.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
