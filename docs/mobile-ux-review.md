# Review Desain & UX Mobile — Home, Onboarding, Register

Tanggal: 11 Des 2026 · Cakupan: aplikasi Expo/React Native `wondr-merchant-mobile` dalam mode mock (`EXPO_PUBLIC_USE_MOCK=true`).
Kerangka: `design-critique` (kesan pertama, usability, hierarki, konsistensi, aksesibilitas) dan `ui-ux-pro-max` (prioritas aksesibilitas → sentuhan → form → navigasi, ditambah pencarian pedoman `ux` dan `react-native`).
Konsep visual: [kanvas Wondr Merchant UX Concepts](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS) (privat, bagikan dari menu Share jika tim perlu membuka).

## Ringkasan

Gaya visual aplikasi sudah konsisten dengan prototipe: tipografi Plus Jakarta Sans, tombol pill teal, aksen lime, dan kartu berbingkai tipis. Layar mudah dikenali sebagai satu produk. Masalah terbesar justru ada pada **alur**:

1. Di Register, pengguna bisa **terjebak** setelah kembali dari Langkah 5 ke Langkah 4 karena akun didaftarkan dua kali. Setelah pendaftaran terkirim, tombol back Android juga membuka lagi form yang sudah terkunci.
2. Isian Onboarding dan Register **hilang** saat pengguna mundur satu langkah, dan seluruh pengajuan hilang saat aplikasi ditutup.
3. Di Home, aksi utama "Terima Pembayaran" (PRD HOME-01) **tersembunyi** di balik FAB berlabel "QRIS".

| Layar | Status | Alasan singkat |
| --- | --- | --- |
| Home | **Cukup baik dengan perbaikan** | Ringkasan uang masuk dan transaksi terbaca jelas. Aksi utama masih ambigu, outlet tampil dua kali, dan tab Settlement terlalu menonjol untuk data yang belum tersedia. |
| Onboarding (Langkah 5–10, status, revisi) | **Perlu revisi** | Isian langkah 7 hilang saat mundur, ringkasan tidak menunjukkan apa yang kurang, dan tidak ada penjelasan manfaat atau persiapan sebelum mulai. Halaman status juga belum punya linimasa. |
| Register (Langkah 1–4, jalur HP beda) | **Perlu revisi** | Pengguna bisa buntu setelah kembali dari Langkah 5. Tombol nonaktif tanpa penjelasan, error dan loading hanya lewat Alert, dan validasi nomor HP baru muncul di Langkah 4. |
| Lintas layar | **Cukup baik dengan perbaikan** | Komponen konsisten. Masih ada kontras di bawah standar (link oranye, border input, placeholder), teks 9,5–12,5 px, dan beberapa area sentuh di bawah 44 px. |

## Metode dan platform yang diuji

| Platform | Hasil | Catatan |
| --- | --- | --- |
| Android emulator (AVD `Medium_Phone_API_37.0`, Expo Go, port 8082) | **Diuji** (tanpa pembaca layar) | Percobaan pertama (11 Des) gagal: emulator hang, layar hitam, load average ±48. Percobaan kedua dan ketiga (12 Des, setelah mesin restart, emulator tanpa jendela dengan GPU software dan animasi sistem dimatikan) berhasil. Yang dijalankan: Login, Register 1–4, Onboarding 5–10, kirim pendaftaran, halaman Status, Home (tab Transaksi dan Settlement), tombol back fisik, keyboard, pemilih galeri, dan font scale 1,6×. Halaman Revisi dan alur Disetujui → Home hanya dijalankan di web. TalkBack, kamera, dan unggah foto > 5 MB belum diuji. |
| Web (react-native-web, Chromium headless, Playwright) — 360×740 dan 320×568 | **Diuji** | Alur yang ditelusuri: Login → Register 1–4 → jalur HP beda → Onboarding 5–10 → status → simulasi disetujui → Home. Navigasi kembali dan validasi kosong atau salah juga dicoba. Screenshot tersimpan di folder sementara sesi dan tidak dimasukkan ke repo. |
| iOS | **Tidak diuji** | Xcode/simctl tidak tersedia di mesin ini. |
| Kode sumber | **Dibaca** | `src/app/(main)/home.tsx`, `src/app/register/*`, `src/app/onboarding/*`, `src/components/ui/*`, `src/mocks/auth.ts`, PRD, dan kontrak API. |

Keterbatasan mode web yang memengaruhi bukti:

- `Alert.alert` di react-native-web tidak menampilkan apa-apa. Pesan gagal yang memakai Alert disimpulkan dari kode, kecuali yang sudah dilihat langsung di Android (lihat R-1).
- Ukuran teks sistem (Dynamic Type/font scale), kamera, dan pembaca layar tidak bisa diuji di web dan belum diuji di emulator.
- Temuan yang bergantung pada hal-hal tersebut ditandai **Perlu verifikasi di perangkat**.

Hasil Android native yang sudah terlihat langsung (Login → Register, ringkasan; temuan lainnya ada di bagian temuan):

- Keyboard **tidak** menutupi tombol "Lanjut" di Langkah 1, 2, 3, dan 4. Layar mengecil sehingga footer naik di atas keyboard. Kekhawatiran soal `KeyboardAvoidingView` hanya-iOS tidak terbukti di emulator ini.
- Tombol ✓ pada keyboard hanya menutup keyboard dan memindahkan fokus ke tombol Kembali, tidak melanjutkan ke langkah berikutnya (tidak ada `onSubmitEditing`).
- Di OTP, alamat email yang dicetak tebal terpotong di tengah ("rina@kopisenja" / ".id").
- Di Android, kembali dari Langkah 5 ke Langkah 4 mempertahankan password yang sudah diisi (layar sebelumnya tetap ada di stack).

## Penilaian per layar

### Home — Cukup baik dengan perbaikan

- **Kesan pertama (2 detik):** mata langsung tertuju ke kartu teal "Rp649.000". Ini tepat. Namun aksi utama tidak terlihat sebagai aksi: tombol "QRIS" mengambang di bawah dan menutupi isi (lihat H-1).
- **Hierarki:** urutannya logo + pemilih outlet → sapaan → tab Transaksi/Settlement → kartu ringkasan → promo POS → grafik → transaksi. Nama usaha tidak muncul, padahal diminta PRD HOME-01. Label outlet tampil dua kali, di pill atas dan di dalam kartu.
- **Usability:** pull-to-refresh, sembunyikan nominal, dan baris transaksi yang bisa diketuk sudah berfungsi. Tab Settlement mendapat bobot visual yang sama dengan Transaksi, padahal di mode real datanya "belum tersedia" dan tombolnya hanya menampilkan "Fitur ini belum tersedia".
- **Yang sudah baik:** angka besar dengan tombol mata (ada `accessibilityLabel`), status transaksi memakai warna **dan** teks ("Berhasil/Kedaluwarsa"), badge notifikasi "9+", serta label aksesibilitas pada baris pembayaran dan grafik.

### Onboarding — Perlu revisi

- **Manfaat dan progres:** tidak ada layar yang menjelaskan manfaat atau berkas yang perlu disiapkan. Splash hanya menampilkan tagline selama 1,5 detik, lalu langsung ke Login. "Langkah x dari 10" membantu, tetapi menyatukan dua konteks berbeda (buat akun vs isi data usaha). Jalur HP beda juga terdiri dari tiga layar yang semuanya tertulis "Langkah 1".
- **Usability:** Langkah 5 (QRIS) dan 6 (besaran) langsung lanjut saat kartu diketuk. Cepat, tetapi polanya berbeda dari langkah lain. Langkah 7–9 memakai validasi saat tombol ditekan dengan error per field, dan ini sudah benar. Ringkasan (Langkah 10) punya tombol "Ubah" per bagian yang kembali ke ringkasan setelah disimpan. Ini pola yang bagus.
- **Masalah:** isian Langkah 7 hilang saat mundur (O-2), ringkasan tidak menandai bagian yang kurang (O-3), tombol "Kirim pendaftaran" tanpa indikator loading, dan halaman status tanpa linimasa.

### Register — Perlu revisi

- **Urutan form:** Rekening + HP → Email → OTP → Password. Urutan ini masuk akal secara mental, tetapi kontrak API meminta register (dengan password) **sebelum** OTP. Ini sudah tercatat di `TODO(BE)`, dan di mode real layout memaksa layar tetap di Langkah 1 dengan Alert "Pendaftaran belum tersedia".
- **Label dan petunjuk:** label ada di dalam kotak (11 px) dan cukup jelas. Petunjuk penting seperti "10 digit rekening BNI" hanya muncul sebagai placeholder dengan kontras 2,22:1, sehingga hilang begitu pengguna mulai mengetik.
- **Keyboard:** `keyboardType` sudah tepat (number-pad, email-address) dan `autoComplete` dipakai (`tel`, `email`, `one-time-code`, `new-password`). Belum ada `returnKeyType`/`onSubmitEditing`, jadi tombol ✓ di keyboard tidak melanjutkan (dilihat di Android). `KeyboardAvoidingView` hanya aktif di iOS (`src/components/ui/screen.tsx:72`). Di emulator Android footer tetap terlihat di atas keyboard karena window ikut mengecil. **Perlu verifikasi di iOS dan di Android dengan mode edge-to-edge.**
- **Validasi, loading, dan error:** lihat R-1 sampai R-4.
- **Input tersimpan saat diperbaiki:** ya, jika error muncul di layar yang sama (email salah format tetap ada, lihat screenshot `21-email-invalid`). Tidak, jika pengguna mundur sebelum menekan Lanjut (lihat O-2).
- **Yang sudah baik:** password rules tercentang langsung (live), konfirmasi password memberi error inline "Password belum sama", nomor HP yang diawali 0 otomatis dibuang, nomor dimasking di layar HP beda, dan hitung mundur kirim ulang OTP berfungsi.

## Temuan, diurutkan dari dampak terbesar

| ID | Dampak | Layar | Temuan | Status verifikasi |
| --- | --- | --- | --- | --- |
| R-1 | Tinggi | Register Langkah 4 | Kembali dari Langkah 5 lalu "Lanjut" lagi membuat pengguna buntu | Terverifikasi (web + kode) |
| O-5 | Tinggi | Status pengajuan (Android) | Tombol back fisik dari halaman Status membuka lagi form Langkah 9 setelah pendaftaran terkirim | Terverifikasi (Android) |
| O-2 | Tinggi | Onboarding & Register | Isian hilang saat mundur; seluruh pengajuan hilang saat aplikasi ditutup | Terverifikasi (web + Android) |
| H-1 | Tinggi | Home | Aksi utama "Terima Pembayaran" tersembunyi; label FAB "QRIS" ambigu | Terverifikasi (web + Android) |
| H-2 | Sedang | Home → tab Settlement | Tombol dan baris settlement mengarah ke dialog "Fitur ini belum tersedia"; data rekening dan format tanggal tidak konsisten | Terverifikasi (Android) |
| O-4 | Sedang | Onboarding Langkah 9 dan Revisi | Kartu foto menampilkan nama berkas internal; "Ulangi" selalu membuka kamera; catatan revisi tetap merah setelah foto diganti | Terverifikasi (Android + web) |
| O-6 | Sedang | Status dan Revisi | Tidak ada tombol kembali, keluar akun, atau linimasa | Terverifikasi (Android + web) |
| R-2 | Sedang | Register 1–4, Ringkasan | Tombol nonaktif tanpa alasan; pesan error di Langkah 1 tidak pernah tampil | Terverifikasi (web) |
| R-3 | Sedang | OTP, Password, Ringkasan | Error hanya lewat Alert; tidak ada loading pada aksi jaringan | Kode (Alert tidak tampil di web) |
| R-4 | Sedang | Register & Onboarding | Validasi tidak sejalan dengan PRD/kontrak dan muncul jauh dari field | Kode + PRD |
| O-1 | Sedang | Onboarding | Tidak ada penjelasan manfaat/persiapan; progres tidak dikelompokkan | Terverifikasi (web) |
| O-3 | Sedang | Ringkasan & Status | Ringkasan tidak menunjukkan yang kurang; status tanpa linimasa | Terverifikasi (web + PRD) |
| R-5 | Sedang | Ringkasan → Email | Email bisa diganti dari ringkasan tanpa OTP ulang | Kode |
| X-1 | Sedang | Lintas layar | Kontras link oranye, border input, fokus, dan placeholder di bawah WCAG | Dihitung dari token |
| X-2 | Rendah | Lintas layar | Area sentuh < 44 px dan tombol galeri berupa ikon saja | Kode |
| X-3 | Rendah | Lintas layar | Teks kecil (9,5–12,5 px) dan tinggi komponen tetap; font scaling belum diuji | Kode; perlu verifikasi di perangkat |
| X-4 | Rendah | Lintas layar | Gaya bahasa campur informal dan formal | Terverifikasi (web) |

### R-1 · Pengguna buntu setelah kembali dari Langkah 5 ke Langkah 4 — Tinggi

- **Kondisi:** akun sudah dibuat di Langkah 4, lalu pengguna menekan Kembali di "Jenis pengajuan", mengisi password lagi, dan menekan Lanjut.
- **Bukti:** di web, layar tetap di `/register/password` (screenshot `52-password-resubmit`). `src/app/register/password.tsx:23-39` memanggil `auth.register` lagi, dan mock menolak email yang sama (`src/mocks/auth.ts:67`, 409 `EMAIL_ALREADY_USED`). Di Android emulator hal ini terlihat langsung: dialog "Gagal membuat akun — Email sudah digunakan." dengan satu tombol OK, tanpa jalan keluar yang jelas. Kontrak real juga menjadikan email unik (PRD AUTH-01).
- **Dampak:** pengguna mengira pendaftarannya rusak dan bisa menyerah di tengah registrasi.
- **Usulan:**
  - Setelah register berhasil, lewati panggilan ulang. Jika `passwordSet` sudah true, tombol Lanjut cukup menavigasi.
  - Atau kunci riwayat: `router.replace` ke Langkah 5 dan sembunyikan tombol Kembali ke langkah akun.
  - Untuk 409, tampilkan pesan dengan aksi "Lanjutkan pendaftaran" atau "Masuk".

### O-5 · Tombol back membuka lagi form setelah pendaftaran terkirim — Tinggi

- **Kondisi:** pengguna menekan "Kirim pendaftaran", lalu menekan tombol back fisik di halaman Status (Android).
- **Bukti (Android emulator):**
  - Back dari Status membawa pengguna ke Langkah 9 "Ambil foto dokumen", lengkap dengan foto yang sudah diunggah. Maju ke Ringkasan, mencentang persetujuan, dan menekan Kirim memunculkan dialog "Gagal mengirim pendaftaran — Draft pengajuan terkunci."
  - Review mengirim dengan `router.replace("/onboarding/status")` (`src/app/onboarding/review.tsx`), sehingga langkah sebelumnya tetap ada di stack. `gestureEnabled: false` di `onboarding/_layout.tsx` hanya menahan gestur geser iOS, bukan tombol back Android.
  - PRD BC-07: data dan berkas terkunci setelah SUBMITTED.
- **Dampak:** pengguna melihat form yang tampak bisa diedit lalu ditolak dengan pesan teknis. Mereka bisa mengira pendaftarannya gagal dan mengirim ulang.
- **Usulan:** setelah kirim, reset stack navigasi sehingga Status menjadi satu-satunya layar. Pasang `BackHandler` atau `router.dismissAll()` sebelum `replace`. Beri Status tombol "Keluar" (lihat O-6).
- **Artefak:** [Status pengajuan](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Status).

### O-2 · Isian hilang saat mundur dan saat aplikasi ditutup — Tinggi

- **Kondisi:**
  1. Mengisi Langkah 7, menekan Kembali ke Langkah 6, lalu maju lagi.
  2. Mengetik email lalu kembali ke Langkah 1.
  3. Menutup aplikasi di tengah pengajuan.
- **Bukti:**
  - Screenshot `66-info-filled` → `67-info-after-back`: nama usaha, tahun, jenis, dan kategori kosong lagi. Field disimpan di state lokal (`src/app/onboarding/business-info.tsx:24-27`) dan baru masuk store saat Lanjut.
  - Screenshot `23-email-after-back`: email kosong (`src/app/register/email.tsx:15`).
  - Store tidak dipersistenkan (`src/store/onboarding-store.ts`, juga dicatat di `docs/project-context.md`).
  - PRD ONB-01 meminta "data tersimpan sebagai DRAFT di setiap langkah dan bisa dilanjutkan kemudian".
- **Dampak:** form terpanjang di aplikasi harus diulang. Ini risiko besar untuk pedagang yang mengisi sambil melayani pembeli.
- **Usulan:**
  - Tulis ke store setiap kali field berubah, bukan hanya saat Lanjut.
  - Persistenkan store, misalnya memakai `expo-secure-store` atau storage untuk data non-sensitif.
  - Simpan draft ke backend per langkah (`onboarding.save`) setelah akun ada.
  - Tampilkan "Tersimpan otomatis" sebagai penanda.

### H-1 · Aksi utama Home ambigu — Tinggi

- **Kondisi:** Home dibuka setelah login.
- **Bukti:**
  - FAB berlabel "QRIS" (`src/app/(main)/home.tsx:271`) membuka QRIS statis. Untuk QR dengan nominal, pengguna harus menekan "Buat QRIS Dinamis" di footer layar itu (`src/components/payments/qris.tsx:54`).
  - PRD HOME-01/QR-09 meminta "tombol Terima Pembayaran" dan akses QRIS statis sebagai dua hal terpisah.
  - Di 360×740, FAB menutupi caption grafik. Di 320×568, FAB menutupi judul "Uang masuk 7 hari" (`sm-A0-home`).
  - Nama usaha tidak tampil. Outlet tampil dua kali (`home.tsx:101` dan `:157`), padahal BC-01 menetapkan satu merchant satu outlet.
- **Dampak:** aksi yang paling sering dipakai saat ada pembeli butuh dua ketukan dan harus ditebak. Ruang atas layar juga terpakai untuk kontrol yang tidak relevan.
- **Usulan:** taruh dua tombol di kartu ringkasan, yaitu **Terima Bayar** (utama, gelap) dan **QRIS Statis** (outline), lalu hapus FAB. Tampilkan nama usaha sebagai judul halaman. Hapus pemilih outlet atau tunggu keputusan PM. Turunkan Settlement menjadi kartu ringkas "Settlement berikutnya 15:00 WIB".
- **Artefak:** [Home — tindakan utama jelas](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Main).

### R-2 · Tombol Lanjut nonaktif tanpa alasan — Sedang

- **Kondisi:** Langkah 1 (rekening < 10 digit atau HP < 9 digit), Langkah 2 (email kosong), Langkah 3 (OTP < 6), Langkah 4 (aturan belum terpenuhi), dan Ringkasan (persetujuan belum dicentang).
- **Bukti:**
  - Screenshot `11-reg-account-partial`: rekening "12345" dengan tombol abu-abu tanpa pesan apa pun.
  - Pesan "Nomor rekening BNI harus 10 digit" (`src/app/register/account.tsx:23-24`) tidak pernah bisa muncul karena tombol nonaktif (`:47`).
  - Di Ringkasan (`90-review`), tombol abu-abu terlihat sementara kedua checkbox ada di bawah lipatan.
  - Pola ini berbeda dengan Langkah 7–9 yang validasinya berjalan saat tombol ditekan.
  - Pedoman `ui-ux-pro-max` (Forms, "Submit Button Not Pre-Disabled") menyatakan tombol yang dinonaktifkan sampai form valid menyembunyikan apa yang kurang.
- **Dampak:** pengguna menebak-nebak, terutama di Ringkasan yang panjang.
- **Usulan:** biarkan tombol aktif dan validasi saat ditekan. Tampilkan error di bawah field disertai jumlah digit yang kurang, lalu fokus ke field pertama yang salah. Nonaktifkan tombol hanya selama request berjalan. Di Ringkasan, letakkan persetujuan tepat di atas tombol.
- **Artefak:** [Register Langkah 1](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Account) dan [Ringkasan](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Review).

### R-3 · Error lewat Alert dan tanpa loading — Sedang

- **Kondisi:** OTP salah atau kedaluwarsa, kirim ulang OTP mencapai batas (429), gagal membuat akun, gagal mengirim pendaftaran, dan gagal memuat kota atau kategori.
- **Bukti:**
  - 11 pemanggilan `Alert.alert` di `src/app/register` dan `src/app/onboarding`, termasuk `otp.tsx:38`.
  - `Button` sudah punya prop `loading` (`src/components/ui/button.tsx:16`), tetapi Verifikasi, Lanjut di Password, dan Kirim pendaftaran (`review.tsx:101`) hanya memakai `disabled`/ref, sehingga tidak ada spinner.
  - Kirim ulang OTP ditampilkan dua kali: teks hitung mundur dan link pudar dengan opacity 0,5, yang kontrasnya 2,14:1 (`otp.tsx:84`).
- **Dampak:** Alert menutup konteks sehingga pengguna harus mengingat pesannya setelah menutup. Tanpa loading, pengguna cenderung mengetuk berulang atau mengira aplikasi macet, terutama saat mengunggah foto di Ringkasan.
- **Usulan:** tampilkan error inline di dekat field (OTP, password) atau sebagai banner di atas form untuk error umum. Pakai `loading` pada semua aksi jaringan. Gabungkan informasi kirim ulang dalam satu baris: "Kirim ulang dalam 01:29 · sisa 3 kali". Tampilkan masa berlaku kode 5 menit sesuai PRD AUTH-02.
- **Artefak:** [Register OTP](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Otp).

### R-4 · Validasi tidak sejalan dengan PRD/kontrak dan muncul di tempat yang salah — Sedang

- **Bukti dan dampak:**
  - **Nomor HP:** Langkah 1 hanya memeriksa panjang ≥ 9. Format "harus diawali 08" baru dicek server di Langkah 4 (`src/mocks/auth.ts`, field `phone`) dan muncul sebagai Alert, tiga layar setelah field-nya.
  - **Password:** klien mewajibkan 8–12 karakter, huruf besar/kecil, dan karakter spesial, dengan `maxLength={12}` (`password.tsx:45`). PRD AUTH-01 hanya meminta "minimal 8 karakter berisi huruf dan angka". Batas 12 karakter juga diam-diam memotong password yang ditempel dari password manager.
  - **Nama tampilan QRIS:** maksimal 25 karakter sudah diterapkan, tetapi aturan karakter ONB-02 (huruf, angka, spasi, titik, koma, tanda hubung) belum divalidasi.
  - **Jenis usaha:** tersedia pilihan "Badan usaha (CV/PT)" (`src/constants/onboarding.ts:15`), padahal BC-02 menyatakan badan usaha di luar cakupan.
  - **Besaran usaha:** memakai omzet **per tahun**, sedangkan PRD ONB-01/QR-08 memakai **omzet per bulan**.
- **Usulan:** samakan aturan dengan PRD/kontrak dan validasi di field asal. Petakan `details[].field` dari error 422 ke field terkait. Hapus `maxLength` 12 atau naikkan ke batas backend. Konfirmasi poin jenis usaha dan omzet ke PM (lihat pertanyaan di bawah).

### O-1 · Tidak ada penjelasan manfaat, persiapan, dan progres per tahap — Sedang

- **Bukti:**
  - Dari Login, "Daftar jadi merchant" langsung membuka "Isi data rekening aktif" tanpa konteks (`10-reg-account-empty`).
  - KTP dan foto toko baru diminta di tengah alur.
  - Progres "Langkah x dari 10" adalah satu angka panjang, sementara tiga layar jalur HP beda semuanya tertulis "Langkah 1" (`src/app/register/phone-*.tsx`).
- **Dampak:** pengguna bisa berhenti di tengah karena belum menyiapkan KTP atau foto. Mereka juga tidak tahu masih berapa lama.
- **Usulan:** tambahkan layar "Sebelum daftar" yang menjelaskan manfaat, daftar berkas, estimasi ±10 menit, dan empat tahap (Akun · Usaha · Dokumen · Kirim). Pakai empat tahap itu sebagai indikator progres di setiap layar, dengan sub-langkah per tahap.
- **Artefak:** [Sebelum daftar](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Prep).

### H-2 · Tab Settlement penuh jalan buntu — Sedang

- **Bukti (Android):**
  - "Lihat Semua Settlement" membuka dialog "Semua settlement — Fitur ini belum tersedia di aplikasi." Setiap baris settlement punya tanda panah ">" tetapi hanya membuka dialog serupa (`home.tsx`, `soon()`).
  - Sheet "Jadwal settlement" menyebut rekening BNI ••8812, padahal rekening yang didaftarkan berakhiran ••7890.
  - Format tanggal campur: "12 Des 2026" di kartu, "12 Desember 2026" di judul grup.
  - Tombol "QRIS" mengambang menimpa baris settlement paling bawah yang terlihat.
  - Sesi login tidak bertahan: menutup lalu membuka lagi app kembali ke Login (sudah tercatat di `docs/project-context.md`).
- **Dampak:** pengguna mengetuk elemen yang tampak aktif dan hanya mendapat penolakan. Data rekening yang tidak cocok bisa menurunkan kepercayaan pada informasi keuangan.
- **Usulan:** sembunyikan tombol dan tanda panah selama detail settlement belum ada. Pakai satu kartu "Settlement berikutnya" di Home (lihat artboard Home). Samakan sumber nomor rekening dengan data pendaftaran dan satu format tanggal.

### O-4 · Kartu foto: nama berkas, tombol "Ulangi", dan catatan revisi — Sedang

- **Bukti:**
  - Di Android, foto dari galeri tampil sebagai "36.png · 100 KB · tersimpan" (nama internal picker). Thumbnail 64×72 px kecil untuk menilai apakah foto tajam.
  - Tombol "Ulangi" selalu memanggil `pick("CAMERA")` (`src/components/onboarding/photo-card.tsx:76`), walaupun foto awal dipilih dari galeri.
  - Di halaman Revisi (web), setelah foto diganti, kotak merah "Foto lokasi usaha — Papan nama dan bagian depan toko belum terlihat…" tetap tampil tanpa tanda sudah diperbaiki. Kartu diberi nomor "1." walaupun hanya satu.
  - Di Langkah 9, tombol galeri hanya berupa ikon dokumen tanpa teks.
- **Dampak:** pengguna tidak bisa memastikan foto yang benar tersimpan dan tidak diberi pilihan sumber saat mengganti. Catatan merah yang bertahan memberi kesan perbaikan belum diterima.
- **Usulan:** tampilkan thumbnail besar dengan tombol "Ganti foto" yang membuka pilihan Kamera atau Galeri. Hilangkan nama berkas atau ganti dengan nama jenis dokumen. Setelah diganti, ubah catatan menjadi hijau "Foto baru siap dikirim". Beri label teks pada tombol galeri.
- **Artefak:** [Kartu foto](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Photo).

### O-6 · Status dan Revisi tanpa jalan keluar dan linimasa — Sedang

- **Bukti:** halaman Status dan Revisi tidak punya tombol kembali, tombol keluar akun, atau tautan ke bantuan selain "Hubungi Merchant Care" yang masih menampilkan dialog placeholder (`status.tsx`, `TODO(konten)`). Linimasa dan perkiraan waktu (PRD ONB-05) belum ada.
- **Dampak:** pengguna yang ingin ganti akun atau keluar tidak punya aksi di layar ini. Tidak ada gambaran tahap berikutnya.
- **Usulan:** tambahkan menu "Keluar" di header, linimasa tiga tahap, dan kontak Merchant Care sungguhan setelah PO menyediakan datanya.
- **Artefak:** [Status pengajuan](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Status).

### O-3 · Ringkasan tidak menandai kekurangan; status tanpa linimasa — Sedang

- **Bukti:**
  - Ringkasan hanya menampilkan "-" untuk data kosong. Persetujuan dan alasan tombol nonaktif berada di luar layar (`90-review`). PRD ONB-09 meminta "data dan berkas yang belum lengkap beserta tautan langsung ke langkahnya".
  - Halaman status hanya punya satu baris status (`src/app/onboarding/status.tsx`). PRD ONB-05 meminta linimasa, catatan verifikator, dan perkiraan waktu.
  - Panel "Simulasi (hanya untuk demo slicing)" tampil di mode mock (`status.tsx:128`). Ini wajar untuk demo, tetapi pastikan tidak ikut ke build rilis.
- **Usulan:** tambahkan banner "1 bagian belum lengkap" dengan link langsung ke langkahnya, ikon status per kartu, dan persetujuan yang menempel di footer. Halaman status perlu linimasa SUBMITTED → IN_REVIEW → hasil, lengkap dengan waktu.
- **Artefak:** [Ringkasan](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Review).

### R-5 · Email bisa diganti dari ringkasan tanpa verifikasi ulang — Sedang

- **Bukti:** di Ringkasan, "Akun login → Ubah" (`review.tsx:116`) membuka Langkah 2. Setelah disimpan, pengguna langsung kembali ke ringkasan (`useStepNav`) tanpa OTP. Akun sudah dibuat dengan email lama di Langkah 4.
- **Dampak:** email login di ringkasan tidak lagi sama dengan email akun. Pengguna bisa gagal login atau tidak menerima email status.
- **Usulan:** jadikan email hanya-baca setelah akun dibuat, atau sediakan alur ganti email dengan OTP baru. Keputusan ini perlu dari PM/BE.

### X-1 · Kontras di bawah standar — Sedang

| Elemen | Warna | Rasio | Syarat |
| --- | --- | --- | --- |
| Link "Cek ketentuan jenis rekening" (12,5 px, oranye) | `#E2600F` di putih | 3,55:1 | 4,5:1 — **gagal** |
| Border input dan select | `#CFDCDA` di putih | 1,41:1 | 3:1 non-teks — **gagal** |
| Border checkbox dan aturan password belum terpenuhi | `#9FB6B3` | 2,14:1 | 3:1 — **gagal** |
| Indikator fokus input (teal) | `#3DD5D0` | 1,81:1 | 3:1 — **gagal** |
| Placeholder yang memuat petunjuk ("10 digit rekening BNI") | `#A3B1AF` | 2,22:1 | 4,5:1 jika berisi informasi — **gagal** |
| Teks `subtle` (status "Dibatalkan", footer splash) | `#6B7C7A` | 4,38:1 | 4,5:1 — **sedikit di bawah** |
| Garis OTP | `#DCE5E4` | 1,28:1 | 3:1 — **gagal** |
| Teks utama `muted`, link `#B4500A`, success, danger, ink di teal | — | 5,1–9,9:1 | **lulus** |

- **Usulan:**
  - Pakai `colors.link` untuk link kecil.
  - Ubah border input ke sekitar `#7A8C8A` (≈3,5:1) dan gunakan `tealDark` untuk fokus.
  - Pindahkan petunjuk dari placeholder ke teks bantuan di bawah field.
  - Gelapkan `subtle` sedikit.
- Rasio sekarang vs usulan: [Kontras warna](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Tokens). Contoh penerapan di field ada di artboard [Register Langkah 1](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-Account).

### X-2 · Area sentuh di bawah 44 px — Rendah

| Elemen | Ukuran | Lokasi |
| --- | --- | --- |
| Info jadwal settlement | 32×32, tanpa hitSlop | `home.tsx:352` |
| Segmented Transaksi/Settlement dan Pemilik/Kasir | tinggi 38 | `home.tsx:368`, `login.tsx` |
| Button `sm` (Lihat Semua Transaksi, Ambil Foto) | tinggi 40 | `button.tsx:77` |
| Button `link` (Ubah, Ulangi, Kirim ulang kode, Lupa password) | tinggi 36 | `button.tsx` |
| Hapus email (ikon 16 + hitSlop 10) | ±36 | `register/email.tsx` |
| Hapus pencarian kategori | ±32 | `onboarding/category.tsx` |
| Tombol galeri foto (ikon `file` saja) | 44×40 | `photo-card.tsx:141` |

- Tombol mata di Home (32 + hitSlop 10) dan checkbox (32 + hitSlop 6) sudah memenuhi lewat hitSlop.
- Tombol galeri punya label aksesibilitas, tetapi ikon dokumen tidak terbaca sebagai "galeri" secara visual.
- **Ukuran terukur di Android (area elemen tanpa hitSlop):** tombol "Ubah" di Ringkasan 34×36 dp, checkbox 32 dp tinggi, tombol mata 32×32 dp, segmented 38 dp, pill outlet 36 dp, tombol `sm` 40 dp, galeri foto 44×40 dp. Notifikasi, Akun, dan Kembali sudah 44×44 dp.
- Enam tombol "Ubah" di Ringkasan memiliki nama aksesibilitas yang sama ("Ubah"), sehingga pengguna TalkBack tidak bisa membedakan bagian mana yang diubah. Tambahkan label seperti "Ubah rekening dan nomor HP".
- "Syarat & Ketentuan" di Ringkasan berupa teks biasa, bukan tautan, sehingga pengguna tidak bisa membacanya sebelum menyetujui.
- **Usulan:** minimal 44 px untuk semua kontrol. Beri tombol galeri label teks "Pilih dari galeri".

### X-3 · Teks kecil dan tinggi tetap — Rendah

- **Bukti:**
  - Nilai di grafik berukuran 9,5 px (`revenue-chart.tsx:71`) dan label hari 11 px.
  - Label field 11 px (`text-field.tsx:119`, `select-field.tsx:99`), hint 11,5 px, subjudul layar 12,5 px, dan tag "Segera Hadir" 10 px.
  - Tombol memakai `height: 48` dengan `numberOfLines={1}`. Header 52 dan segmented 38 juga bertinggi tetap.
- **Diuji di Android dengan font scale 1,6×:** tata letak tetap terbaca dan footer tetap di atas keyboard, tetapi tombol "Ubah nomor yang dimasukkan" terpotong menjadi "Ubah nomor yang dimasukk…" di layar HP beda, karena `numberOfLines={1}` dan tinggi tetap. Teks "Belum punya akun? Daftar jadi merchant" di Login hampir menyentuh tepi kanan.
- **Dampak:** sulit dibaca di luar ruangan atau oleh pengguna yang lebih tua. Pada skala font besar, label tombol terpotong.
- **Usulan:** jadikan 12 px batas bawah, dengan 13 px untuk label dan petunjuk. Ganti `height` dengan `minHeight` dan izinkan label tombol membungkus ke dua baris. iOS Larger Text belum diuji.
- **Artefak:** [Teks besar](https://claude.ai/artifact/TPw7jbbMAE13VKMbRfMTeS#artboard-LargeText).

### X-4 · Gaya bahasa campur — Rendah

- **Bukti:** gaya informal ("Masukin email", "Pastiin", "udah sesuai") bercampur dengan gaya formal ("Masukkan kode OTP 6 digit", "Periksa lagi data kamu"). Ada juga kalimat kaku: "Email akan digunakan untuk user login ke halaman wondr merchant".
- **Usulan:** pilih satu nada, misalnya santai baku ("Masukkan email kamu"), dan tulis ulang judul serta subjudul secara konsisten.

## Aspek yang sudah bekerja dengan baik

- Token desain terpusat di `src/theme` dan komponen bersama (`Screen`, `TextField`, `SelectField`, `Button`, `OptionCard`, `Notice`) membuat tampilan antarlayar konsisten.
- Label aksesibilitas tersedia pada tombol ikon utama (Kembali, Notifikasi, Akun, mata, hapus email), dengan `accessibilityRole` tab/checkbox/header dan `accessibilityState`.
- Validasi saat tombol ditekan di Langkah 7–9 sudah memberi error per field. Error hilang saat field diubah, dan Langkah 9 menunjukkan foto wajib yang kurang di kartunya.
- Pola "Ubah → simpan → kembali ke ringkasan" (`useStepNav`) memudahkan koreksi.
- Jalur HP beda menjelaskan tiga langkah pembaruan secara jelas dan menyediakan jalan keluar "Ubah nomor yang dimasukkan". Nilai yang sudah diisi tetap ada saat kembali (`14-back-to-account-retained`).
- Pemilih kategori punya pencarian dengan highlight dan pesan kosong yang memberi contoh kata kunci.
- Di 320×568 (web) tidak ada scroll horizontal dan tidak ada teks yang terpotong. Pada font scale 1,6× di Android masih ada satu tombol yang terpotong (lihat X-3).
- Photo picker di Android bekerja tanpa meminta izin, dan sheet pilihan (jenis usaha) punya tombol "Tutup" yang terbaca pembaca layar.
- Footer dan keyboard: pada semua layar form yang dicoba di Android, tombol utama tetap terlihat di atas keyboard.

## Belum terverifikasi

Semua poin di bawah perlu dicek langsung di perangkat Android dan iOS:

- Perilaku keyboard di iOS (footer tertutup atau tidak) dan di Android dengan edge-to-edge.
- Halaman Revisi dan alur Disetujui → Home di Android (di web sudah dijalankan).
- Font scale besar di iOS (Larger Text) dan di layar Onboarding 7–10 Android (hanya Login dan Register 1 yang diuji pada 1,6×).
- Pembaca layar (TalkBack/VoiceOver), termasuk urutan baca label di dalam kotak input dan keenam tombol "Ubah".
- Izin dan hasil kamera (pemilih galeri Android modern tidak meminta izin).
- Unggah foto lebih dari 5 MB.
- Performa grafik dan transisi di perangkat nyata. Emulator ini terlalu lambat untuk menilainya.

## Tiga prioritas

1. **Jangan sampai pengguna buntu atau kehilangan data** (R-1, O-2, O-5): cegah register ganda, simpan isian saat berubah, simpan draft per langkah, dan kunci navigasi setelah pendaftaran terkirim.
2. **Jadikan "Terima Bayar" aksi utama Home** (H-1): dua tombol di kartu ringkasan, nama usaha sebagai judul, dan FAB dihapus.
3. **Satukan pola validasi dan umpan balik form** (R-2, R-3, X-1): tombol tetap aktif, error inline, `loading` pada aksi jaringan, serta border dan petunjuk dengan kontras yang lulus.

## Pertanyaan untuk PM dan backend

1. **Urutan OTP dan register:** kontrak meminta register dengan password sebelum OTP, sementara alur sekarang meminta OTP dulu. Mana yang dipakai? Jawaban ini menentukan desain R-1 dan R-5.
2. **Draft per langkah (ONB-01):** apakah endpoint `onboarding.save` bisa dipanggil per langkah sebelum semua field lengkap? Apakah data rekening dan HP disimpan di draft yang sama?
3. **Outlet:** PRD BC-01 menetapkan satu outlet, tetapi Home dan mock punya pemilih outlet ("Kopi Senja – Tebet/Kemang"). Apakah pemilih outlet dihapus?
   **Dijawab 15 Des 2026 (PRD v2.2):** tidak dihapus. Multi-outlet masuk cakupan dan pemilih outlet dipakai di mode real (OUT-09, M10). Usulan "label outlet tampil dua kali" tetap berlaku: cukup satu pemilih di atas.
4. **Settlement di Home:** data settlement masih mock-only. Apakah tab Settlement tetap ada, atau cukup kartu ringkas sampai API tersedia?
5. **Jenis usaha dan besaran:** apakah "Badan usaha (CV/PT)" dihapus sesuai BC-02? Apakah besaran usaha diubah ke omzet per bulan sesuai ONB-01/QR-08, dan apakah UBE (usaha besar) masih relevan?
6. **Ganti email setelah akun dibuat:** dikunci, atau dibuat alur ganti email dengan OTP?
7. **Aturan password:** samakan dengan AUTH-01 (min. 8 huruf dan angka) atau dengan aturan klien saat ini? Berapa panjang maksimum yang diterima backend?
8. **Masa berlaku dan sisa kirim ulang OTP:** apakah respons API menyediakan `expiresAt` dan sisa kuota, agar bisa ditampilkan seperti di artboard OTP?
