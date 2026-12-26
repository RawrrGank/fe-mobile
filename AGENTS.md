This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Git Workflow

- Jangan mengembangkan atau commit langsung di `main`. Push ke `main` otomatis mengirim OTA ke penguji.
- Sebelum mengubah berkas, `git fetch` lalu buat branch baru dari `origin/main` (`feat/<nama>` atau `fix/<nama>`). Jika sudah di branch kerja untuk tugas yang sama, lanjutkan di situ.
- Perubahan masuk ke `main` lewat pull request. Merge dilakukan oleh user.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Arsitektur Komponen

Aturan ini berlaku setiap kali agen membuat atau mengubah komponen UI.

- **Atomic Design** — Tidak ada lapisan atoms terpisah: elemen dasar (`AppText`, `Button`, `Icon`, `Logo`) berada di `molecules/`. Gunakan molecules untuk elemen dasar dan gabungan elemen dengan satu fungsi, dan organisms untuk bagian UI yang lebih kompleks. Gunakan templates jika beberapa layar berbagi layout yang sama. Pertahankan file route dan `_layout.tsx` di `src/app/` sesuai konvensi Expo Router. Simpan komponen yang hanya dipakai satu fitur di dekat fitur tersebut. Buat abstraksi dan folder tambahan jika tanggung jawab atau penggunaan ulangnya jelas.
- **Barrel files** — Gunakan `index.ts` sebagai API publik direktori komponen atau fitur yang diimpor oleh modul lain. Ekspor secara eksplisit hanya komponen dan tipe yang menjadi API publik. Gunakan path langsung ke modul tujuan untuk impor internal. Periksa circular dependency dan pertahankan default export yang diperlukan Expo Router.
- **Props parent–child** — Gunakan aliran data satu arah dan props bertipe TypeScript. Parent mengelola state dan aksi yang digunakan bersama, lalu meneruskan data dan callback seperti `onChange` atau `onSubmit` ke child. Child boleh menyimpan state UI lokal untuk kebutuhannya sendiri. Beri props nama yang jelas dan gunakan `children` untuk komposisi konten.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Project context

Read [`docs/project-context.md`](docs/project-context.md) for the app's purpose, current flows, architecture, and API/mock boundaries before planning project changes. It is the canonical project-specific context; keep this file focused on agent instructions and avoid duplicating that overview.

## Distribusi testing (APK + OTA)

Panduan lengkap: [`docs/eas-testing.md`](docs/eas-testing.md). Perubahan JS/TS, styling, mock data, dan aset sampai ke penguji lewat `eas update` (otomatis saat push ke `main`). Perubahan di bawah ini **tidak bisa lewat OTA** dan butuh APK baru:

- Menambah/menghapus library native (mis. `expo-camera`)
- Mengubah `app.json` yang bersifat native: permission, icon, splash, package name
- Upgrade versi Expo SDK
- Menaikkan `version` di `app.json` (mengubah `runtimeVersion`, APK lama tidak menerima update baru)

Jika sebuah perubahan termasuk daftar itu, agent WAJIB:

1. Memberi tahu user di akhir pekerjaan bahwa APK perlu dibuild ulang dan penguji harus install ulang.
2. Menyarankan menjalankan `bash scripts/eas-build.sh` (build APK preview saja; `scripts/eas-setup.sh` hanya untuk setup awal). Jangan menjalankannya sendiri tanpa diminta, karena build memakan kuota EAS dan butuh login.
3. Memperbarui `docs/eas-testing.md` jika aturan atau script-nya berubah.
