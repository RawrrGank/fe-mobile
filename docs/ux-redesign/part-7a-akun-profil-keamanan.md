# Part 7A — Akun, Profil, dan Keamanan

Status: Arah C dipilih; Part 7A selesai · 18 Des 2026

Sumber: [Laporan audit](../mobile-ux-audit.md) (T-12, T-7; inventaris `/account`, `/kasir/profile`, `/change-password`), PRD v2.2 (AUTH-05, AUTH-07, AUTH-10, AUTH-11, CSH-02), [`(main)/account.tsx`](../../src/app/%28main%29/account.tsx), [`kasir/profile.tsx`](../../src/app/kasir/profile.tsx), [`change-password.tsx`](../../src/app/change-password.tsx), [`use-logout.ts`](../../src/hooks/use-logout.ts).

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2. Template visual: [template-ui.md](template-ui.md). Analisis ini dari membaca kode dan dokumen; tidak ada uji perangkat baru.

Cakupan: layar Akun Pemilik, Profil Kasir (juga dipakai Pemilik di Mode Kasir), dan Ubah Password (biasa dan wajib untuk kasir dengan password awal). Di luar cakupan: Notifikasi Pembayaran (7B), lupa password dan login (Part 8), sheet password awal saat membuat kasir (T-9, Part 4).

## 1. Tujuan pengguna

- **Pemilik:** melihat identitas usaha (nama, status, kode merchant/MID untuk urusan bank), mengatur keamanan (ganti password, keluar dari semua perangkat bila HP hilang), dan keluar.
- **Kasir:** login pertama langsung ganti password awal tanpa bingung, lalu sesekali ganti password atau keluar saat ganti sif.
- **Keduanya:** tahu ke mana minta bantuan.

## 2. Inventaris dan alur saat ini

| Layar | Isi sekarang | Catatan |
|---|---|---|
| `/account` (Pemilik) | Avatar + nama + "Pemilik · nama usaha" + email; kartu Status merchant (badge), Kode merchant, MID, Kota; lalu satu daftar: Kasir (POS) + badge, Outlet, **satu baris per outlet** (NMID + rekening), Produk & Stok, Notifikasi pembayaran, Ubah password, Bantuan, Keluar, Keluar dari semua perangkat | Perangkat: bisa dipakai, keluar minta konfirmasi. Kode: hingga 10 outlet disisipkan di tengah daftar, sehingga Ubah password dan Keluar turun jauh; menu operasional (POS, Produk) bercampur dengan pengaturan akun |
| `/kasir/profile` | Avatar + nama + peran + username; Kembali ke beranda pemilik (Pemilik), Notifikasi pembayaran, Ubah password, Bantuan, Keluar; Notice info panjang untuk kasir | Kode: **Keluar langsung `logout()`** tanpa konfirmasi, walau keranjang mungkin berisi (pola T-7). Notice 3 kalimat di bawah daftar |
| `/change-password` | Judul + subjudul, Notice (wajib), 3 field password, `PasswordRules`, footer tetap "Simpan Password" (+ Keluar bila wajib) | **T-12** Perangkat: saat keyboard terbuka, footer menutupi field konfirmasi dan galatnya; Simpan terasa tidak bereaksi. Sukses memakai `Alert` lalu pindah layar |
| Bantuan | `Alert` berisi teks | Kode: `TODO(PM)` — tautan pusat bantuan dan Merchant Care belum ditetapkan |

## 3. Prioritas UX (maks. 3)

### P1 — Akun Pemilik campur aduk dan memanjang

- **Bukti:** Kode (`account.tsx`: `outlets?.map(...)` di tengah `ListItem`; Kasir (POS) dan Produk & Stok di daftar yang sama dengan Ubah password). Audit menandai layar "Baik" hanya karena bisa dibuka.
- **Dampak:** Pemilik dengan banyak outlet harus menggulir melewati daftar outlet untuk mencari Ubah password atau Keluar; POS dan Outlet sudah punya pintu di Beranda (Part 1) dan Beranda POS (Part 4), jadi di sini menambah panjang tanpa tujuan baru.
- **Usulan:**
  - Kepala profil: nama, "Pemilik · nama usaha", email. Status merchant hanya tampil bila **bukan** Aktif (baris peringatan); Aktif tidak perlu badge.
  - Bagian **Usaha**: Kode merchant dan MID sebagai baris yang bisa disalin; Outlet · N outlet (satu baris ke daftar outlet, tanpa menyisipkan tiap outlet); Kasir (POS) · status.
  - Bagian **Pengaturan**: Notifikasi pembayaran (7B), Ubah password.
  - Bagian **Bantuan**.
  - **Keluar** terpisah di paling bawah (lihat P3).
  - Bagian dipisah pita abu tipis (pola Part 4 B / Part 6).

### P2 — Ubah password: tombol menutupi isian (T-12)

- **Bukti:** Perangkat (T-12); Kode (`Screen footer` berisi tombol Simpan).
- **Dampak:** galat konfirmasi tidak terlihat, Pemilik/Kasir mengira tombol rusak. Bagi kasir pada login pertama, ini menghambat mulai bertransaksi.
- **Usulan:**
  - Tombol Simpan di bawah field (ikut tergulir), bukan footer tetap; tombol keyboard "Berikutnya" berpindah ke field berikutnya, "Selesai" di field terakhir menekan Simpan.
  - Saat gagal, gulir dan fokus ke galat pertama.
  - Konfirmasi menampilkan "Cocok ✓" langsung saat sama; aturan password dicentang langsung (sudah ada) dan diletakkan tepat di bawah Password baru.
  - Mode wajib (kasir, password awal): judul "Buat password baru", satu kalimat alasan, tanpa tombol Kembali; "Keluar" sebagai tautan kecil.
  - Sukses: layar tujuan menampilkan toast "Password diubah", bukan `Alert` yang harus ditutup.

### P3 — Keluar dan keamanan belum jelas akibatnya

- **Bukti:** Kode (`account.tsx`: "Keluar dari semua perangkat" berupa baris `muted` tepat di bawah Keluar; `kasir/profile.tsx`: Keluar tanpa konfirmasi; Bantuan = `Alert` dengan TODO(PM)).
- **Dampak:** dua aksi keluar yang berbeda akibatnya terlihat mirip dan berdempetan; kasir bisa kehilangan keranjang dari Profil walau header Mode Kasir sudah diberi konfirmasi di Part 5.
- **Usulan:**
  - **Keamanan** sebagai bagian sendiri di Pengaturan: Ubah password, dan "Keluar dari semua perangkat" dengan keterangan "Pakai bila HP hilang atau dipinjam. Semua sesi dicabut, termasuk di HP ini." (dialog konfirmasi tetap).
  - **Keluar** biasa sebagai satu baris merah di paling bawah, terpisah pita.
  - Profil Kasir: Keluar memakai dialog yang sama dengan header Part 5 ("Keluar dan buang N item?") bila keranjang berisi; bila kosong, langsung keluar.
  - Bantuan: baris datar; isi sementara mengikuti teks sekarang sampai PM menetapkan kanal. Kasir: "Lupa password? Minta pemilik usaha mengatur ulang" (CSH-02).
  - Notice panjang di Profil Kasir dipendekkan jadi satu baris keterangan di bawah kepala profil.

## 4. Status dan kasus tepi

Profil bisnis gagal dimuat (pesan + Coba lagi, bukan teks galat mentah); merchant Ditangguhkan; Pemilik di Mode Kasir (Profil menampilkan "Kembali ke beranda pemilik"); kasir wajib ganti password (tanpa Kembali); galat dari server per field (password lama salah); huruf 1,5×.

## 5. Lingkup Artifact (Tahap 2)

Satu kanvas Part 7A, 3 arah pembanding, mobile 390×844, Bahasa Indonesia, data fiktif (Rina Wijaya, Kopi Senja, kode merchant k7q2, MID fiktif).

- Layar: Akun Pemilik, Profil Kasir/Pemilik di Mode Kasir, Ubah Password (biasa dan wajib), dialog keluar, dialog keluar dari semua perangkat, toast sukses.
- Tweaks: peran (Pemilik / Kasir / Pemilik di Mode Kasir), status merchant (Aktif / Ditangguhkan), jumlah outlet (1 / 6), keranjang berisi, password wajib, ukuran huruf.
- Arah (draf):
  - **A · Daftar bergrup:** satu layar dengan bagian Usaha / Pengaturan / Keamanan / Bantuan / Keluar.
  - **B · Kartu identitas + menu ringkas:** kepala profil memuat kode merchant & MID (salin), di bawahnya hanya 4–5 baris menu; keamanan dalam satu layar "Keamanan" tersendiri.
  - **C · Dua tab Profil | Keamanan:** tab Profil (identitas, usaha), tab Keamanan (password, sesi, keluar).

## 6. Pertanyaan terbuka

- Apakah Produk & Stok perlu tetap ada di Akun? Usulan: tidak, cukup di Beranda POS (Part 4).
- Kanal Bantuan resmi (PM).

## 7. Tiga arah pembanding (kanvas)

Kanvas: https://claude.ai/artifact/1bJGTksUPCimG3cpBMUHTd (slug 04c9edd8-7c6c-4601-84c6-0fcedacf5d40). `Alur.dc.html` dengan prop `varian` A/B/C; `ArahB`/`ArahC` membungkusnya. Tweaks: peran (Pemilik / Kasir / Pemilik di Mode Kasir), ditangguhkan, banyak outlet, keranjang berisi, password wajib, ukuran huruf.

Sama di ketiga arah: baris datar dipisah pita #F2F6F5; status Ditangguhkan sebagai baris peringatan (Aktif tanpa badge); Kode merchant dan MID bisa disalin; Outlet satu baris "N outlet"; Keluar baris merah terpisah di bawah; Keluar dari semua perangkat dengan keterangan "Pakai bila HP hilang atau dipinjam" + dialog; Keluar kasir dengan keranjang berisi → dialog "Keluar dan buang N item?"; Ubah password dengan tombol Simpan di bawah kolom, galat per kolom, "Cocok ✓", aturan dicentang langsung, tombol Lihat/Sembunyi, sukses = toast; mode wajib tanpa Kembali.

| Arah | Struktur | Kelebihan | Risiko |
|---|---|---|---|
| A · Daftar bergrup | Kepala profil lalu bagian Usaha / Pengaturan / Keamanan / Bantuan / Keluar | Semua terlihat tanpa pindah layar; paling dekat dengan aplikasi | Paling panjang untuk Pemilik |
| B · Kartu identitas | Kartu tosca (nama, peran, email) + bawah putih Kode merchant \| MID yang bisa disalin; menu 5 baris; Keamanan di layar sendiri | Paling ringkas; identitas untuk urusan bank langsung terlihat | Ubah password satu ketukan lebih jauh |
| C · Tab Profil \| Keamanan | Segmen lime di bawah kepala profil | Keamanan dan Keluar terpisah jelas dari info usaha | Keluar tersembunyi di tab kedua |

Catatan cek: membaca kode dan uji logika dengan node (tiap varian × peran, alur password wajib sampai sukses); belum dilihat tampilannya.

## 8. Keputusan — Arah C (18 Des 2026)

Pemilik repo memilih **C · tab Profil | Keamanan** tanpa revisi tambahan. Catatan untuk implementasi: karena Keluar ada di tab Keamanan, tab terakhir yang dibuka sebaiknya tidak diingat antarsesi, supaya Akun selalu terbuka di tab Profil.
