# Backlog ide dan improvement mobile

Daftar usulan untuk pengembangan Wondr Merchant setelah cakupan yang sudah disepakati. Gunakan backlog ini untuk menilai manfaat dan biaya sebelum memilih ide. Pekerjaan yang memenuhi requirement, menutup gap implementasi, atau menyelesaikan milestone tetap dilacak di dokumen asalnya. [PRD Wondr Merchant](<PRD - wondr Merchant.md>) · [Rencana implementasi mobile](IMPLEMENTATION_PLAN.md) · [Konteks proyek](project-context.md)

Semua item berstatus **Usulan**. **P1** layak divalidasi lebih dulu, **P2** perlu bukti kebutuhan atau koordinasi lintas tim, dan **P3** cocok untuk eksplorasi. Ukuran **S/M/L** adalah perkiraan kasar berdasarkan perubahan alur dan dependensi.

## Pembayaran dan dukungan merchant

| ID | Usulan | Prioritas / ukuran | Hasil yang bisa diuji | Dependensi |
| --- | --- | --- | --- | --- |
| BL-01 | **Simpan nominal QRIS favorit.** OWNER yang sering menagih nominal tetap bisa memilih nominal tersimpan di Terima Pembayaran. | P1 / S | Ketuk nominal favorit untuk mengisi keypad. OWNER masih bisa mengubah nominal dan harus mengonfirmasi sebelum QR dibuat. | Penyimpanan preferensi per akun pada perangkat. |
| BL-02 | **Cari pembayaran dengan nomor referensi.** OWNER bisa menemukan satu pembayaran saat mencocokkan bukti bayar yang diterima. | P1 / M | Menempel nomor referensi penyedia atau mitra menemukan pembayaran yang tepat meski berada di luar halaman pertama. Hasil mengikuti hak akses dan batas riwayat. | Pencarian di API mutasi. |
| BL-03 | **Salin ringkasan transaksi untuk bantuan.** _(Selesai di kode, 28 Des 2026.)_ OWNER bisa menyiapkan konteks sebelum menghubungi dukungan. | P1 / S | Aksi salin menyertakan nomor referensi, nominal, status, dan waktu dari detail QRIS. Ringkasan mengecualikan nomor rekening, NIK, serta kredensial. | Data detail pembayaran yang sudah tersedia. |
| BL-04 | **Unduh rincian satu pencairan dalam CSV.** OWNER bisa mencocokkan pembayaran dalam satu batch settlement dengan pembukuan. | P2 / M | CSV memuat periode, referensi pembayaran, bruto, MDR, dan dana bersih. Total dari baris CSV cocok dengan ringkasan pencairan. | Konfirmasi bahwa rincian per pembayaran tersedia untuk seluruh batch. |

## Mode Kasir dan pengelolaan produk

| ID | Usulan | Prioritas / ukuran | Hasil yang bisa diuji | Dependensi |
| --- | --- | --- | --- | --- |
| BL-05 | **Sematkan produk yang sering dijual.** Kasir bisa mengakses produk andalan tanpa mengetik nama atau membuka tab kategori. | P1 / S | Produk yang disematkan muncul di bagian teratas grid untuk akun tersebut. Produk nonaktif hilang dari pintasan dan produk habis tetap tidak bisa ditambahkan. | Preferensi per akun pada perangkat dan data katalog. |
| BL-06 | **Tunda keranjang sebelum checkout.** Kasir bisa melayani pembeli berikutnya saat pembeli sebelumnya masih memilih barang. | P2 / M | Kasir menyimpan dan membuka kembali keranjangnya sendiri. Keranjang tersimpan tidak mereservasi stok dan melalui validasi harga, stok, dan status produk saat checkout. | Kebijakan penyimpanan lokal dan pemisahan draft per akun pada perangkat bersama. |
| BL-08 | **Salin produk untuk mempercepat entri katalog.** OWNER bisa membuat beberapa produk serupa tanpa mengulang pengisian formulir. | P1 / S | Aksi salin membuka form produk baru dengan kategori, satuan, dan harga terisi. SKU baru dibuat saat disimpan. Stok awal diisi terpisah. | Form pembuatan produk dan aturan SKU yang ada. |
| BL-09 | **Hitung stok fisik per kategori.** OWNER bisa memasukkan hasil hitung beberapa produk dan meninjau selisih dalam satu sesi. | P2 / L | Ringkasan menampilkan selisih per produk sebelum konfirmasi. Jika stok berubah saat sesi berlangsung, OWNER harus meninjau ulang baris yang terdampak. Koreksi yang diterapkan tercatat di riwayat stok. | Desain sesi hitung dan dukungan API untuk koreksi dengan pemeriksaan perubahan stok. |
| BL-10 | **Buat daftar belanja dari stok menipis.** OWNER bisa mengubah peringatan stok menjadi daftar barang yang perlu dibeli. | P3 / M | OWNER memilih barang, mengatur jumlah yang akan dibeli, lalu menyalin atau membagikan daftar. Stok baru berubah ketika penerimaan barang dicatat. | Data stok menipis dan penyimpanan daftar belanja. |

## Onboarding

| ID | Usulan | Prioritas / ukuran | Hasil yang bisa diuji | Dependensi |
| --- | --- | --- | --- | --- |
| BL-11 | **Daftar persiapan sebelum mulai pengajuan.** Calon merchant bisa menyiapkan dokumen dan foto usaha sebelum mengisi form. | P1 / S | Dari layar awal pengajuan, calon merchant bisa melihat daftar persiapan, membedakan dokumen wajib dan kondisional, lalu langsung mulai mengisi. Contoh foto memakai ilustrasi atau data fiktif. | Daftar persyaratan onboarding dan contoh visual yang sesuai. |

Jika sebuah ide disetujui, tautkan tiketnya dari ID backlog dan masukkan perubahan cakupan ke PRD atau rencana implementasi yang relevan.
