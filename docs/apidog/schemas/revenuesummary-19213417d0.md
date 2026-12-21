# RevenueSummary

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths: {}
components:
  schemas:
    RevenueSummary:
      type: object
      description: >-
        Hanya pembayaran QRIS berstatus SUCCESS (BC-40, ANL-01); pembayaran
        TUNAI tidak dihitung (POS-03). Angka today/last7Days/last30Days selalu
        relatif ke hari ini (WIB) dan tidak dipengaruhi dateFrom/dateTo.
      properties:
        todayTotal:
          type: integer
        todayCount:
          type: integer
          description: Jumlah transaksi QRIS SUCCESS hari ini (WIB).
        last7DaysTotal:
          type: integer
          description: Total hari ini + 6 hari sebelumnya (WIB).
        last7DaysCount:
          type: integer
          description: Jumlah transaksi QRIS SUCCESS 7 hari (hari ini + 6 hari sebelumnya).
        last30DaysTotal:
          type: integer
          description: Total hari ini + 29 hari sebelumnya (WIB).
        transactionCount:
          type: integer
          description: >-
            Jumlah transaksi QRIS SUCCESS 30 hari (hari ini + 29 hari
            sebelumnya).
        avgAmount:
          type: integer
          description: Rata-rata nominal 30 hari.
        dateFrom:
          type: string
          format: date
          description: Awal rentang `daily` yang dipakai (WIB, inklusif).
        dateTo:
          type: string
          format: date
          description: Akhir rentang `daily` yang dipakai (WIB, inklusif).
        daily:
          type: array
          items:
            $ref: '#/components/schemas/DailyPoint'
          description: >-
            Grafik harian (ANL-01/05): satu titik per tanggal dari dateFrom s.d.
            dateTo, berurutan; tanggal tanpa transaksi bernilai 0. Bawaan 7 hari
            terakhir (hari ini + 6 hari sebelumnya).
      x-apidog-orders:
        - todayTotal
        - todayCount
        - last7DaysTotal
        - last7DaysCount
        - last30DaysTotal
        - transactionCount
        - avgAmount
        - dateFrom
        - dateTo
        - daily
      x-apidog-folder: ''
    DailyPoint:
      type: object
      properties:
        date:
          type: string
          format: date
        total:
          type: integer
        count:
          type: integer
      x-apidog-orders:
        - date
        - total
        - count
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
