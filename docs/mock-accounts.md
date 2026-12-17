# Akun Mock untuk Demo

Berlaku saat `EXPO_PUBLIC_USE_MOCK=true`. Semua nilai di bawah adalah data demo, bukan kredensial sungguhan.

| Peran | Login | Password | Catatan |
| --- | --- | --- | --- |
| Pemilik demo (OWNER) | `rina@kopisenja.id` | `Pemilik123!` | Nama yang tampil "Rina Lestari". |
| Pemilik demo lain | Email dengan format valid | Password saat registrasi atau login pertama | Password disimpan selama sesi demo. |
| Kasir (CASHIER) | `k7q2.andi` | `Kasir123!` | Baru bisa login setelah Pemilik mengaktifkan Kasir (POS) |
| Kasir baru | Dibuat otomatis, contoh `k7q2.budisantoso` | Acak, contoh `Kasir4821!` | Ditampilkan sekali saat dibuat atau di-reset. Wajib diganti saat login pertama. |

## Cara mencoba

1. Masuk di tab Pemilik, ketuk kartu "Kasir (POS)" di beranda, lalu aktifkan.
2. Keluar, lalu masuk di tab Kasir dengan akun kasir di atas.
3. Pemilik juga bisa membuka Mode Kasir dari menu POS tanpa login ulang.

## Perilaku mock yang perlu diketahui

- Semua data hanya ada di memori. Setelah aplikasi di-reload, POS kembali nonaktif, kasir dan password kembali ke awal, dan order baru hilang.
- Lupa password Pemilik memakai OTP demo `123456` yang berlaku 15 menit dan sekali pakai untuk setiap permintaan. Password hasil reset juga dipakai saat login berikutnya.
- Lima percobaan login salah berturut-turut mengunci akun demo selama 15 menit. Reset password Pemilik atau reset oleh Pemilik untuk akun Kasir membuka kunci di mode mock.
- Menonaktifkan POS menonaktifkan semua kasir. Setelah POS diaktifkan lagi, aktifkan kasirnya dari menu Akun Kasir.
- Register mock menerima kode OTP 6 digit apa saja. Nomor rekening `0000000000` menyimulasikan rekening tidak ditemukan, `0000000001` rekening sudah terpakai, dan `0000000002` rekening tanpa HP terdaftar.
- QR di mode demo tidak menerima pembayaran sungguhan. Gunakan tombol "Simulasikan pembayaran".
