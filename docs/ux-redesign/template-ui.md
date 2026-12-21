# Template UI redesain wondr Merchant

Aturan visual yang disepakati selama Part 1–3 (18 Des 2026). Berlaku untuk semua part berikutnya.

- **Tanpa tombol, banner, atau kartu kotak membulat** untuk aksi dan info sekunder. Menurut user, bentuk itu "terlalu AI". Gunakan **baris datar** (ikon atau titik status, judul, keterangan, chevron atau tautan) yang dipisah garis tipis `#EDF2F1`.
- Tombol aksi utama tetap berbentuk pil penuh (mis. Buat QR, Konfirmasi). Aksi sekunder berupa tautan teks teal `#0F6E6A`.
- **QRIS** dibuka dari tombol mengambang di bawah tengah (pil gelap `#1F2D2B` dengan ikon QR), sama seperti `styles.fab` aplikasi.
- **Isian nominal**: outlet berupa baris datar; nominal (3em) di tengah ruang kosong; keypad 3×4 selebar layar menempel di bawah, **tanpa garis dan tanpa latar** (angka di atas putih, sorotan pil abu-abu saat ditekan, tinggi 68 px); tombol utama di bawah keypad. Mengikuti isian nominal Mode Kasir.
- Tautan "Lihat semua" diletakkan di kanan judul bagian (mis. Transaksi terakhir).
- Status ditandai dengan titik berwarna dan teks: kuning `#B26B00` untuk menunggu, merah `#B3261E` untuk gagal, hijau teks `#0C7A52` untuk berhasil. Nonaktif ditulis dengan warna netral, bukan merah.
- Istilah tetap mengikuti aplikasi: Transaksi hari ini, Terima Pembayaran, QRIS Statis, Settlement.
- Setiap part dimulai dengan 3 arah pembanding. Setelah user memilih, arah itu ditandai "terpilih" di kanvas dan dicatat di md.
- Status "sudah selesai/berhasil" pada jadwal memakai teks **tosca tua `#0F6E6A`** (warna wondr), tanpa chip.
- Hindari info ganda: satu angka utama per bagian. Rekening dan rincian dipindah ke layar detail.
- Jadwal settlement ditampilkan sebagai stepper satu baris (titik + garis, tosca tua untuk yang selesai).
- **Pengecualian (18 Des, Part 5):** user membebaskan bentuk di Mode Kasir; ubin produk boleh kartu membulat berbingkai.

## Warna hanya dari palet aplikasi (18 Des 2026)

Jangan membuat warna turunan baru (mis. tosca muda #E6F8F7). Kontrol yang aktif atau terpilih, termasuk segmen, chip, dan dropdown filter, memakai lime #D7E84A dengan teks #12302D, seperti segmen Katalog/Riwayat.

## Jangan kotak di dalam kartu (18 Des 2026)

Untuk membedakan info dalam satu kartu ringkasan, boleh bagi jadi dua bidang selebar kartu: atas tosca (angka utama), bawah putih dengan pemisah #DCE5E4 (info pendukung), plus titik warna status bila perlu. Pita gelap dan lime ditolak (18 Des). Jangan pakai ubin, pill, atau kotak kecil di dalamnya, baik membulat maupun bersudut tegas.
