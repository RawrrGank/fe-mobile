# Part 8 — Pemulihan akses (Login dan Lupa password)

Status: Arah A untuk Lupa password; layar Masuk tidak diubah; Part 8 selesai · 18 Des 2026

Sumber: [Laporan audit](../mobile-ux-audit.md) (T-10, T-12; inventaris `/login`, `/forgot-password`), PRD v2.2 (AUTH-04, AUTH-06, AUTH-07, AUTH-08, CSH-02), [`(auth)/login.tsx`](../../src/app/%28auth%29/login.tsx), [`(auth)/forgot-password.tsx`](../../src/app/%28auth%29/forgot-password.tsx), [`services/auth.ts`](../../src/services/auth.ts).

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2. Template visual: [template-ui.md](template-ui.md). Analisis ini dari membaca kode dan dokumen; tidak ada uji perangkat baru.

Cakupan: layar Masuk (tab Pemilik dan Kasir) beserta galatnya, alur Lupa password Pemilik (email → OTP → password baru), dan jalan keluar bagi Kasir yang lupa password atau terkunci. Di luar cakupan: pendaftaran merchant (T-3), ganti password dari dalam aplikasi (Part 7A).

## 1. Tujuan pengguna

- **Pemilik:** masuk cepat; bila lupa password, memulihkan sendiri lewat email tanpa bingung soal kode OTP yang kedaluwarsa atau belum datang.
- **Kasir:** masuk dengan kode outlet + username + password di awal sif; bila lupa atau terkunci, tahu persis apa yang harus diminta ke pemilik.
- **Keduanya:** bila salah, tahu apa yang salah dan berapa lama harus menunggu, tanpa dialog yang menutupi isian.

## 2. Inventaris dan alur saat ini

| Layar | Isi sekarang | Catatan |
|---|---|---|
| `/login` | Pita tosca tua + logo + tagline; lembar putih: judul, segmen Pemilik/Kasir (lime), Email atau Kode outlet + Username, Password, "Lupa password?" (Pemilik) atau teks abu (Kasir); footer Masuk + "Daftar jadi merchant" | Perangkat: galat per kolom jelas; huruf 1,5× diperiksa. **T-10**: label/tepi kolom tidak memfokuskan, area input 28 dp, ikon mata ±38 dp. Kode: akun terkunci, kredensial salah (kasir), outlet nonaktif, dan galat lain memakai `Alert` |
| `/forgot-password` langkah 1 | Judul "Pulihkan akun pemilik", Email pemilik, footer "Kirim Kode OTP" | Perangkat: titik awal jelas |
| `/forgot-password` langkah 2 | Subjudul (berlaku 15 menit, sekali pakai), Kode OTP, Password baru, aturan, Konfirmasi, tautan "Kirim ulang kode", footer "Simpan Password Baru" | Belum terverifikasi di perangkat. Kode: 4 kontrol + footer tetap (pola T-12); kirim ulang tanpa jeda atau hitung mundur; sukses = `Alert` lalu kembali |
| Kasir lupa password | Satu kalimat abu: "Minta pemilik usaha mengatur ulang…" | Kode: tidak bisa diketuk, tidak menyebut data yang perlu disampaikan ke pemilik |

## 3. Prioritas UX (maks. 3)

### P1 — Lupa password: OTP dan password baru dijejalkan dalam satu layar

- **Bukti:** Kode (`forgot-password.tsx`: langkah 2 berisi OTP, password, aturan, konfirmasi, kirim ulang, dan footer tetap); Audit (layar belum terverifikasi; T-12 untuk pola footer yang menutupi isian).
- **Dampak:** Pemilik yang sedang menyalin OTP dari email harus juga memikirkan password baru; bila OTP salah, galatnya baru muncul setelah semua kolom diisi. Kirim ulang tanpa jeda mudah diketuk berkali-kali, lalu kode lama tidak berlaku.
- **Usulan (3 langkah + selesai):**
  1. **Email** → "Kirim kode".
  2. **Kode OTP**: 6 kotak angka (tempel/isi otomatis), email tujuan termasking + "Ganti email"; hitung mundur masa berlaku 15:00; "Kirim ulang" aktif setelah 60 detik dengan hitung mundur; lanjut otomatis saat 6 angka terisi dan galat OTP (salah/kedaluwarsa/sudah dipakai) langsung di bawah kotak.
  3. **Password baru**: Password + Ulangi, aturan dicentang langsung, "Cocok ✓" (pola Part 7A), tombol Simpan di bawah kolom.
  4. **Selesai**: layar "Password diubah" + tombol "Masuk sekarang" yang mengisi email di layar Masuk.
  - Ketergantungan: `resetPassword` menerima OTP + password sekaligus (Kode `services/auth.ts`). Ada `POST /auth/otp/verify`, tetapi aplikasi memanggilnya hanya dengan `purpose: "REGISTRATION"`; perlu dicek apakah backend menerima tujuan reset password. Bila tidak, langkah 2 hanya memeriksa format dan galat OTP dari server dikembalikan ke langkah 2. Jeda kirim ulang 60 detik perlu dicek dengan batas backend (jangan dikarang).

### P2 — Galat Masuk lewat dialog; akun terkunci tanpa hitung mundur

- **Bukti:** Kode (`login.tsx`: `Alert.alert` untuk `ACCOUNT_LOCKED`, `INVALID_CREDENTIALS`, `OUTLET_INACTIVE`, galat umum); PRD AUTH-06 (5 gagal → terkunci 15 menit; Pemilik bisa membuka kunci kasir lebih awal).
- **Dampak:** dialog menutupi isian lalu hilang; pengguna yang terkunci tidak tahu kapan boleh mencoba lagi dan terus menekan Masuk.
- **Usulan:**
  - Galat tampil sebagai baris status di atas tombol Masuk (titik merah + teks), isian tetap terlihat; kredensial salah juga menandai kolom Password.
  - Terkunci: "Coba lagi dalam 14:32" dengan hitung mundur dari `retryAfterSeconds`; tombol Masuk nonaktif sampai habis. Pemilik: tautan "Lupa password?" di baris itu. Kasir: "Minta pemilik membuka kunci akunmu".
  - Outlet nonaktif (Kasir): "Outlet k7q2-01 tidak aktif. Hubungi pemilik usaha."
  - Jangan menampilkan sisa percobaan kecuali backend mengirimkannya.

### P3 — Kasir buntu saat lupa password; area sentuh kolom kecil (T-10)

- **Bukti:** Kode (`login.tsx`: kalimat abu tanpa aksi di tab Kasir); Perangkat (T-10); PRD CSH-02 (kasir meminta reset ke pemilik).
- **Dampak:** kasir tidak tahu harus menyebut apa ke pemilik; pemilik harus menanyakan ulang username. Ketukan di label/tepi kolom meleset.
- **Usulan:**
  - "Lupa password?" di tab Kasir menjadi tautan yang membuka sheet: langkah singkat ("Minta pemilik membuka Akun Kasir → Atur ulang password"), plus ringkasan **kode outlet + username** yang bisa disalin/dibagikan ke pemilik.
  - Kode outlet yang diingat tampil terisi dengan "Ganti" kecil, supaya kasir di perangkat bersama tidak salah outlet.
  - Seluruh kotak kolom menjadi target fokus (min. 52 dp), tombol Lihat/Sembunyi 44 dp (pola Part 7A).

## 4. Status dan kasus tepi

Email belum terdaftar (pesan netral "Jika email terdaftar…", tidak membocorkan akun); OTP salah / kedaluwarsa / sudah dipakai; kirim ulang terlalu sering; akun belum terverifikasi (alur sekarang ke OTP pendaftaran — dipertahankan); akun terkunci Pemilik vs Kasir; outlet nonaktif; tanpa koneksi; huruf 1,5× dan keyboard terbuka.

## 5. Lingkup Artifact (Tahap 2)

Satu kanvas Part 8, 3 arah pembanding, mobile 390×844, Bahasa Indonesia, data fiktif (email contoh, kode outlet k7q2-01, username k7q2.dimas).

- Layar: Masuk (Pemilik, Kasir) dengan galat inline dan terkunci, sheet Kasir lupa password, Lupa password 3 langkah + selesai.
- Tweaks: kondisi Masuk (Normal / Salah password / Terkunci / Outlet nonaktif), kode OTP demo, ukuran huruf.
- Arah (draf):
  - **A · Langkah per layar:** setiap langkah lupa password satu layar penuh dengan indikator "Langkah 2 dari 3".
  - **B · Satu layar bertahap:** langkah berikutnya terbuka di bawah langkah yang selesai (email dan OTP yang sudah benar menjadi baris ringkas yang bisa diubah).
  - **C · Sheet di atas layar Masuk:** lupa password berjalan dalam sheet bawah, sehingga pengguna tidak meninggalkan layar Masuk; sukses langsung mengisi email.

## 6. Pertanyaan terbuka

- Batas kirim ulang OTP di backend (jeda dan jumlah per jam).
- Apakah backend punya endpoint verifikasi OTP terpisah sebelum set password?

## 7. Tiga arah pembanding (kanvas)

Kanvas: https://claude.ai/artifact/3NRidtJJEFPjz97kvvWYwA (slug 13302121-36de-4712-8405-2a1c79c89e59). `Alur.dc.html` dengan prop `varian` A/B/C; `ArahB`/`ArahC` membungkusnya. Tweaks: hasil Masuk (Berhasil / Salah password / Terkunci / Outlet nonaktif), ukuran huruf.

Sama di ketiga arah (layar Masuk):
- Galat tampil sebagai baris status di atas tombol Masuk (titik merah + teks), kolom terkait bergaris merah; tanpa dialog.
- Terkunci: "Akun terkunci sementara… Coba lagi dalam 14:32", tombol Masuk menjadi "Coba lagi dalam 14:32" dan nonaktif; tautan "Lupa password? Atur ulang sekarang" (Pemilik) atau "Minta pemilik membuka kunci akunmu" (Kasir).
- Kolom: seluruh kotak 56 px menjadi target fokus; Lihat/Sembunyi 44 px; kode outlet yang diingat terisi dengan "Ganti".
- Kasir "Lupa password?" membuka sheet 3 langkah + kode outlet dan username, tombol "Salin untuk dikirim ke pemilik".
- Lupa password: Email → Kode (6 kotak, email termasking, berlaku 15:00, kirim ulang setelah 60 detik, galat salah/kedaluwarsa di bawah kotak, lanjut otomatis) → Password baru (aturan dicentang, "Cocok ✓").

| Arah | Alur lupa password | Kelebihan | Risiko |
|---|---|---|---|
| A · Layar per langkah | Layar penuh, "Langkah n dari 3" + bilah progres; berakhir di layar "Password diubah" + "Masuk sekarang" | Paling fokus; mudah dipahami | Paling banyak perpindahan layar |
| B · Satu layar bertahap | Langkah selesai menjadi baris ringkas ✓ (Email … Ubah, Kode OTP benar) di atas langkah aktif | Konteks tetap terlihat; gampang mengubah email | Layar memanjang di huruf 1,5× |
| C · Sheet di atas Masuk | Sheet bawah "n/3" dengan tombol ×; selesai langsung kembali ke Masuk dengan email terisi dan status hijau "Password diubah" | Tidak meninggalkan layar Masuk; paling sedikit langkah ke login | Sheet + keyboard sempit di ponsel pendek |

Catatan cek: membaca kode dan uji logika dengan node (tiap varian: terkunci → lupa password → OTP salah/benar → password tidak valid/valid → selesai; Kasir outlet nonaktif dan sheet lupa password); belum dilihat tampilannya. Jeda 60 detik dan masa berlaku 15 menit di kanvas hanya contoh; batas sebenarnya menunggu konfirmasi backend.

## 8. Keputusan (18 Des 2026)

- **Layar Masuk tidak diubah.** Galat inline, hitung mundur terkunci, sheet Kasir lupa password, dan perubahan kolom (P2, P3) tidak dipakai; tetap seperti `login.tsx` sekarang.
- **Alur Lupa password (P1) dipakai:** Email → Kode OTP 6 kotak (berlaku 15:00, kirim ulang setelah jeda) → Password baru → Selesai. Tampilan: **Arah A** — layar penuh per langkah dengan "Langkah n dari 3" dan bilah progres, diakhiri layar "Password diubah" + "Masuk sekarang" yang mengisi email di layar Masuk.
