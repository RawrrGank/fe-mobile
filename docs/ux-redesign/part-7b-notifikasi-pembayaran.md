# Part 7B — Notifikasi dan Pengaturan Notifikasi Pembayaran

Status: Arah C dipilih; Part 7B selesai · 18 Des 2026

Sumber: [Laporan audit](../mobile-ux-audit.md) (inventaris `/notifications`, `/payment-voice`), PRD v2.2 (NOTIF-01–07, tabel pemicu notifikasi), [`(main)/notifications.tsx`](../../src/app/%28main%29/notifications.tsx), [`payment-voice.tsx`](../../src/app/payment-voice.tsx), [`in-app-banner.tsx`](../../src/components/ui/organisms/in-app-banner.tsx), [`services/payment-voice.ts`](../../src/services/payment-voice.ts), [`services/notifications.ts`](../../src/services/notifications.ts).

Label bukti: **Perangkat** = uji mock 16 Des · **Kode** = telaah kode 18 Des · **PRD** = PRD v2.2. Template visual: [template-ui.md](template-ui.md). Analisis ini dari membaca kode dan dokumen; tidak ada uji perangkat baru. Audit belum punya nomor T-* untuk area ini.

Cakupan: Pusat Notifikasi (lonceng di Beranda), layar Notifikasi Pembayaran (banner dan suara, dibuka dari Akun tab Profil / Profil Kasir), dan banner pembayaran yang muncul di atas layar saat uang masuk.

## 1. Tujuan pengguna

- **Pemilik, saat jualan ramai:** tahu uang masuk tanpa menatap layar (suara, banner), dan bisa mengecek pembayaran tertentu bila pelanggan bertanya.
- **Pemilik, sesekali:** tidak melewatkan kabar penting yang jarang tapi butuh tindakan (pengajuan perlu revisi, settlement berhasil, outlet berubah, stok menipis) di antara banyak notifikasi pembayaran.
- **Kasir:** mendengar konfirmasi QRIS milik sendiri dan mengatur suaranya tanpa bingung.

## 2. Inventaris dan alur saat ini

| Layar | Isi sekarang | Catatan |
|---|---|---|
| `/notifications` | Tautan "Tandai semua dibaca (N)" di kanan atas; daftar campuran semua jenis: ikon dalam kotak bergaris, judul, isi, jam (hari ini) atau tanggal panjang, titik oranye bila belum dibaca; baris belum dibaca berlatar tosca muda | Perangkat: ada satu tempat untuk notifikasi; navigasi dari push dan penandaan dibaca belum diverifikasi. Kode: tanpa filter atau pengelompokan per hari; latar tosca muda dan oranye #E2600F di luar aturan template |
| `/payment-voice` | Notice info (hanya saat aplikasi terbuka), kartu Banner (1 sakelar) + tombol garis "Tes banner", kartu Suara (2 sakelar) + pemilih outlet (hanya mock, Pemilik) + tombol utama "Tes suara", galat suara di Notice | Perangkat: kontrol terlihat; suara dan preferensi setelah muat ulang belum diuji. Kode: "Sebutkan nominal" tetap aktif walau suara mati; dua tombol tes, dan "Tes suara" berbobot tombol utama |
| Banner pembayaran (`showPaymentBanner`) | Kartu lime melayang 5 detik: "Pembayaran Rp… diterima", "sumber · jam WIB" | Kode: tidak menyebut outlet; tanpa `onPress`, sehingga tidak bisa diketuk ke detail; store hanya menyimpan satu banner, sehingga pembayaran beruntun saling menimpa |

## 3. Prioritas UX (maks. 3)

### P1 — Pusat Notifikasi: kabar penting tenggelam di antara notifikasi pembayaran

- **Bukti:** PRD (NOTIF-03: setiap pembayaran QRIS — statis, Terima Pembayaran, dan POS — mengirim notifikasi ke Pemilik); Kode (`notifications.tsx`: satu `FlatList` tanpa filter; 9 jenis ikon dalam satu daftar).
- **Dampak:** di hari ramai, puluhan "Pembayaran diterima" mendorong "Pengajuan perlu revisi" atau "Stok menipis" ke bawah; Pemilik bisa melewatkan yang butuh tindakan.
- **Usulan:**
  - Chip filter (gaya Part 5/6, lime bila aktif): **Semua · Pembayaran · Perlu tindakan · Info**. "Perlu tindakan" = revisi/ditolak pengajuan, stok menipis; "Info" = settlement, outlet berubah, status pengajuan lain.
  - Dikelompokkan per hari (Hari ini / Kemarin / tanggal) seperti daftar transaksi Part 6.
  - Belum dibaca = judul tebal + titik tosca, **tanpa latar berwarna** (template: tanpa kotak/latar per baris).
  - Notifikasi pembayaran memakai pola baris transaksi: nominal sebagai judul, "sumber · outlet · jam".
  - "Tandai semua dibaca" tetap di kanan atas, berlaku untuk filter yang sedang dipilih.

### P2 — Pengaturan Notifikasi Pembayaran: kontrol tersebar, ketergantungan tidak terlihat

- **Bukti:** Kode (`payment-voice.tsx`: 2 kartu terpisah, 2 tombol tes, `speakAmount` tidak bergantung pada `enabled`, pemilih outlet hanya saat `useMock && !cashier`).
- **Dampak:** pengguna menyalakan "Sebutkan nominal" tetapi suara mati, lalu mengira fiturnya rusak; tombol tes paling menonjol padahal bukan tujuan utama layar.
- **Usulan:**
  - Satu daftar sakelar datar: **Banner di layar**, **Suara**, lalu **Sebutkan nominal** (menjorok, nonaktif dan diberi keterangan "Nyalakan Suara dulu" bila Suara mati), **Outlet yang dibunyikan** (baris ›, Pemilik dengan >1 outlet).
  - Satu baris **"Coba notifikasi"** yang memutar banner dan suara sesuai pengaturan, dengan pratinjau banner di layar.
  - Batasan "hanya saat aplikasi terbuka" sebagai satu keterangan di bawah judul, bukan kotak info.
  - Galat suara (mis. mesin suara tidak tersedia) muncul tepat di bawah baris Suara dengan saran tindakan.
  - Kasir: keterangan Suara "Untuk pesanan QRIS milikmu"; tanpa pilihan outlet.

### P3 — Banner pembayaran: tidak bisa diketuk dan saling menimpa

- **Bukti:** Kode (`showPaymentBanner` tidak memberi `onPress` dan tidak menyertakan outlet; `useInAppBanner` menyimpan satu `current`).
- **Dampak:** di jam ramai, pembayaran kedua menimpa yang pertama sebelum terbaca; Pemilik multi-outlet tidak tahu uang masuk di outlet mana; tidak ada jalan pintas ke detail saat pelanggan menunjukkan bukti bayar.
- **Usulan:**
  - Isi banner: **nominal besar**, "sumber · outlet · jam WIB".
  - Ketuk banner → detail transaksi (Part 2); geser ke atas untuk menutup (sudah ada).
  - Pembayaran beruntun digabung: banner menampilkan yang terbaru + "dan 2 pembayaran lain", ketuk → Riwayat/mutasi dengan filter Hari ini.
  - Warna tetap lime (sukses) dari palet; tanpa oranye.
  - Ketergantungan: outlet di banner butuh nama outlet di payload pembayaran (cek feed `use-payment-voice-feed.ts`; jangan mengarang field).

## 4. Status dan kasus tepi

Belum ada notifikasi; filter tanpa hasil; gagal memuat + Coba lagi; gagal "Tandai semua dibaca"; notifikasi yang tujuannya sudah tidak ada (outlet dihapus); suara mati di perangkat / mesin suara tidak tersedia; Kasir vs Pemilik; Pemilik satu outlet (tanpa pemilih outlet); huruf 1,5×.

## 5. Lingkup Artifact (Tahap 2)

Satu kanvas Part 7B, 3 arah pembanding, mobile 390×844, Bahasa Indonesia, data fiktif.

- Layar: Pusat Notifikasi (dengan filter dan kelompok hari), Notifikasi Pembayaran (pengaturan), banner pembayaran yang bisa dipicu ("Simulasikan pembayaran" di kanvas), detail tujuan cukup berupa toast.
- Tweaks: peran (Pemilik/Kasir), jumlah outlet (1/3), kondisi daftar (Normal/Kosong/Gagal), ukuran huruf.
- Arah (draf):
  - **A · Filter chip + kelompok hari:** satu daftar dengan chip Semua/Pembayaran/Perlu tindakan/Info.
  - **B · "Perlu tindakan" disematkan:** bagian Perlu tindakan selalu di atas (maks. 3, pola Part 4 B), lalu daftar lain per hari; pembayaran beruntun digabung per jam ("5 pembayaran · Rp…").
  - **C · Dua tab Pembayaran | Lainnya:** pembayaran terpisah total dari kabar lain, masing-masing dengan hitungan belum dibaca.

## 6. Pertanyaan terbuka

- Apakah kasir perlu Pusat Notifikasi sendiri? PRD hanya menyebut OWNER; usulan: tidak.
- Apakah pengelompokan notifikasi pembayaran per jam diinginkan, atau setiap pembayaran tetap satu baris?

## 7. Tiga arah pembanding (kanvas)

Kanvas: https://claude.ai/artifact/TEoEMzpWAHyVFgs8ZAdyYc (slug d47ac3c0-537e-4649-9681-901a524e79f9). `Alur.dc.html` dengan prop `varian` A/B/C; `ArahB`/`ArahC` membungkusnya. Tweaks: peran (Pemilik/Kasir — Kasir langsung membuka pengaturan), kondisi Normal/Kosong/Gagal, 3 outlet, ukuran huruf.

Sama di ketiga arah:
- Baris notifikasi datar: titik tosca (belum dibaca) atau kuning tua (perlu tindakan), judul tebal bila belum dibaca, tanpa latar berwarna. Notifikasi pembayaran berjudul "Rp… masuk" dengan "sumber · outlet".
- Dikelompokkan per hari; "N belum dibaca" + "Tandai semua dibaca" (berlaku untuk filter/tab aktif).
- Ikon roda gigi di header → pengaturan.
- Pengaturan: sakelar Banner, Suara, Sebutkan nominal (menjorok, nonaktif + "Nyalakan Suara dulu" bila Suara mati), Outlet yang dibunyikan (Pemilik, >1 outlet); satu tombol "Coba notifikasi" yang memutar banner + menampilkan teks suara; batasan "hanya saat aplikasi terbuka" sebagai satu kalimat.
- Banner lime: nominal besar, "sumber · outlet · jam WIB", bisa diketuk, tombol ×; pembayaran beruntun digabung "dan N pembayaran lain". Tombol demo "simulasikan pembayaran masuk" di bawah daftar.

| Arah | Struktur | Kelebihan | Risiko |
|---|---|---|---|
| A · Chip filter | Semua / Pembayaran · N / Perlu tindakan · N / Info · N | Satu daftar, mudah dipindai; hitungan per jenis | Pemilik harus memilih filter untuk melihat yang penting |
| B · Perlu tindakan disematkan | Bagian "Perlu tindakan · N" (maks. 3, yang belum dibaca) selalu di atas, dipisah pita; pembayaran dalam jam yang sama digabung "N pembayaran · Rp…" | Yang butuh tindakan tidak mungkin terlewat; daftar pembayaran jauh lebih pendek | Butuh logika penggabungan; detail satu pembayaran satu ketukan lebih jauh |
| C · Tab Pembayaran \| Lainnya | Segmen lime dengan hitungan belum dibaca per tab | Pemisahan paling tegas | Kabar "Lainnya" tersembunyi di tab kedua |

Catatan cek: membaca kode dan uji logika dengan node (tiap varian × kondisi, simulasi pembayaran beruntun, peran Kasir); belum dilihat tampilannya.

## 8. Keputusan — Arah C (18 Des 2026)

Pemilik repo memilih **C · tab Pembayaran | Lainnya** tanpa revisi tambahan. Catatan untuk implementasi: lonceng di Beranda sebaiknya membuka tab yang punya notifikasi belum dibaca, dengan prioritas **Lainnya** bila ada kabar yang perlu tindakan, supaya kabar penting di tab kedua tidak terlewat.
