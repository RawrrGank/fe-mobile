# Kebutuhan Backend: Dashboard Analytics Mobile

Diuji 16 Desember 2026 ke `https://be.merchnt.my.id/api/v1` dengan akun demo OWNER, hanya request `GET`. Acuan: [docs API live](https://mn3ubhb30i.apidog.io/), [PRD](<PRD - wondr Merchant.md>), dan [desain Dashboard](https://claude.ai/artifact/Rxz54KD6nGBe1ubdqaKqXt) (privat, perlu dibagikan oleh pemiliknya).

**Pembaruan kontrak 21 Desember 2026.** Ekspor terbaru mendokumentasikan filter tanggal, default tujuh hari untuk `daily` dan jam sibuk, serta cakupan QRIS SUCCESS pada analitik uang masuk. Hasil di bawah berasal dari pengujian sebelum pembaruan kontrak. Perilaku staging setelah rollout perlu diuji ulang. [Ekspor Apidog](apidog/README.md)

## Ringkasan

| No. | Prioritas | Kebutuhan | Endpoint | Bagian yang terhambat |
| --- | --- | --- | --- | --- |
| 1 | Tinggi | Filter `dateFrom` dan `dateTo` | `/analytics/revenue` | Grafik harian bulan lama |
| 2 | Tinggi | Filter `dateFrom` dan `dateTo` | `/analytics/busy-hours` | Jam ramai per 7 hari dan per bulan |
| 3 | Tinggi | Keluarkan pembayaran tunai dari uang masuk QRIS | `/analytics/revenue`, `/analytics/by-source`, `/analytics/busy-hours`, `/analytics/revenue/export` | Ketepatan total, jumlah, dan rata-rata |
| 4 | Sedang | Pastikan rentang bawaan dan tulis di docs | `/analytics/revenue`, `/analytics/busy-hours` | Pengambilan data tanpa filter |

```mermaid
flowchart LR
  subgraph R[Tab Ringkasan]
    A[Total, jumlah, rata-rata]
    B[Sumber uang masuk]
    C[Grafik harian]
    D[Jam ramai]
  end
  subgraph K[Tab Produk dan Kasir]
    E[Penjualan POS dan produk terlaris]
    F[Setoran tunai kasir]
    G[Stok hampir habis]
  end
  H[Unduh rekap]
  A --> S["/analytics/by-source<br/>Tunai ikut terhitung"]
  B --> S
  C --> V["/analytics/revenue<br/>Tanggal diabaikan, tunai ikut terhitung"]
  D --> J["/analytics/busy-hours<br/>Tanggal diabaikan, tunai ikut terhitung"]
  E --> P["/pos/reports/sales<br/>Siap"]
  F --> Q["/pos/reports/cashiers<br/>Siap"]
  G --> T["/pos/stock/low<br/>Siap"]
  H --> X["/analytics/revenue/export<br/>Tunai ikut terhitung"]
```

## 1. Filter tanggal di `/analytics/revenue`

Parameter tanggal diabaikan. Docs live hanya mencantumkan `outletId`.

| Request | Seharusnya | Hasil |
| --- | --- | --- |
| `?dateFrom=2026-11-01&dateTo=2026-11-30` | Data November, Rp0 untuk akun demo | Data 10–16 Desember |
| `?dateFrom=2026-12-15&dateTo=2026-12-15` | Satu titik, 15 Desember | Data 10–16 Desember |

**Yang dibutuhkan**

- `dateFrom` dan `dateTo` inklusif dengan batas hari WIB (BC-38) dan rentang maksimum 6 bulan (BC-39), sama seperti `/analytics/by-source`.
- `daily` berisi satu titik per tanggal dalam rentang. Tanggal tanpa transaksi bernilai 0.
- Bisa dipakai bersama `outletId`.

**Selesai jika** request November tidak mengembalikan tanggal Desember, dan jumlah `daily[].total` sama dengan total `/analytics/by-source` untuk rentang dan outlet yang sama.

## 2. Filter tanggal di `/analytics/busy-hours`

Request November dan request 15 Desember mengembalikan hasil yang sama dengan request tanpa tanggal. Respons hanya berisi jumlah per jam, jadi aplikasi tidak bisa menyaringnya sendiri.

**Yang dibutuhkan:** `dateFrom` dan `dateTo` dengan aturan yang sama seperti nomor 1.

**Selesai jika** jumlah `hours[].count` sama dengan jumlah transaksi `/analytics/by-source` untuk rentang dan outlet yang sama.

## 3. Tunai ikut terhitung sebagai uang masuk QRIS

PRD POS-03 menyatakan pembayaran TUNAI tidak muncul di analitik uang masuk, dan ANL-01 hanya menghitung QRIS. Di akun demo ada satu order tunai Rp16.000 pada 15 Desember.

| Data | Sekarang | Seharusnya |
| --- | --- | --- |
| Total uang masuk | Rp24.711.288 | Rp24.695.288 |
| Jumlah transaksi | 23 | 22 |
| Sumber POS, total | Rp1.008.000 | Rp992.000 |
| Sumber POS, jumlah | 7 | 6 |

Angka pembanding berasal dari `/pos/reports/sales`: `qrisTotal` 992.000 ditambah `externalQrisTotal` 23.703.288.

**Yang dibutuhkan**

- Hitung hanya pembayaran QRIS berstatus SUCCESS di `/analytics/revenue` dan `/analytics/by-source`.
- Perbaiki juga total, sumber POS, dan rincian harian di rekap. CSV Desember sudah terbukti memuat angka lama. Isi PDF belum diperiksa.
- Tunai tetap tampil di bagian order POS pada rekap dan di `/pos/reports/*`.
- Keluarkan tunai juga dari `/analytics/busy-hours`. Total jamnya sekarang 23, seharusnya 22.

## 4. Rentang bawaan

Menurut tim backend, rentangnya 30 hari. Docs `/analytics/busy-hours` masih menulis 7 hari, sedangkan docs `/analytics/revenue` tidak menyebut panjang `daily`.

Hasil uji belum bisa membedakan keduanya, karena merchant demo dibuat 10 Desember dan baru berumur 7 hari. Untuk memastikannya, panggil `/analytics/revenue` pada 17 Desember:

- `daily` mulai 10 Desember dan berisi 8 tanggal: rentangnya lebih dari 7 hari.
- `daily` mulai 11 Desember dan berisi 7 tanggal: rentangnya 7 hari.

**Yang dibutuhkan:** tulis rentang bawaan kedua endpoint di docs.

## Sudah siap dipakai

| Endpoint | Hasil uji |
| --- | --- |
| `/analytics/by-source` | Filter tanggal berfungsi. Tunai perlu diperbaiki (nomor 3). |
| `/analytics/revenue/export` | Bulan, PDF, dan CSV berfungsi. Tunai perlu diperbaiki (nomor 3). |
| `/pos/reports/sales` | Filter tanggal berfungsi |
| `/pos/reports/cashiers` | Filter tanggal berfungsi |
| `/pos/stock/low` | Merespons 200. Daftarnya kosong di akun demo, jadi isi datanya belum teruji. |

## Di luar perbaikan backend

- **Keputusan PM:** ANL-05 masih menetapkan jam ramai, rincian sumber, dan grafik 30 hari hanya di web. Perlu diubah sebelum Dashboard mobile dibuat.
- **Desain mobile:** OUT-09 mewajibkan pemilih outlet di analitik. Desain Dashboard belum memilikinya. `outletId` sudah tercantum di docs live untuk keempat endpoint analytics, tetapi belum diuji.
