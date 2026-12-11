# Akun Mock untuk Demo

Berlaku saat `EXPO_PUBLIC_USE_MOCK=true`. Semua nilai di bawah adalah data demo, bukan kredensial sungguhan.

| Peran | Login | Password | Catatan |
| --- | --- | --- | --- |
| Pemilik (OWNER) | Email apa saja yang formatnya valid, contoh `rina@kopisenja.id` | Apa saja, asal tidak kosong | Login mock tidak mengecek password. Nama yang tampil "Rina Lestari". |
| Kasir (CASHIER) | `k7q2.andi` | `Kasir123!` | Baru bisa login setelah Pemilik mengaktifkan Kasir (POS) |
| Kasir baru | Dibuat otomatis, contoh `k7q2.budisantoso` | Acak, contoh `Kasir4821!` | Ditampilkan sekali saat dibuat atau di-reset. Wajib diganti saat login pertama. |

## Cara mencoba

1. Masuk di tab Pemilik, ketuk kartu "Kasir (POS)" di beranda, lalu aktifkan.
2. Keluar, lalu masuk di tab Kasir dengan akun kasir di atas.
3. Pemilik juga bisa membuka Mode Kasir dari menu POS tanpa login ulang.

## Perilaku mock yang perlu diketahui

- Semua data hanya ada di memori. Setelah aplikasi di-reload, POS kembali nonaktif, kasir dan password kembali ke awal, dan order baru hilang.
- Mengganti password Pemilik tidak memengaruhi login, yang selalu menerima password apa saja. Hanya password lama yang dicek saat ganti password berikutnya.
- Menonaktifkan POS menonaktifkan semua kasir. Setelah POS diaktifkan lagi, aktifkan kasirnya dari menu Akun Kasir.
- Register mock menerima kode OTP 6 digit apa saja.
- QR di mode demo tidak menerima pembayaran sungguhan. Gunakan tombol "Simulasikan pembayaran".
