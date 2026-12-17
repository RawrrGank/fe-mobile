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
      properties:
        todayTotal:
          type: integer
        todayCount:
          type: integer
          description: Jumlah transaksi SUCCESS hari ini (WIB).
        last7DaysTotal:
          type: integer
        last7DaysCount:
          type: integer
          description: Jumlah transaksi SUCCESS 7 hari.
        last30DaysTotal:
          type: integer
        transactionCount:
          type: integer
          description: Jumlah transaksi SUCCESS 30 hari.
        avgAmount:
          type: integer
        daily:
          type: array
          items:
            $ref: '#/components/schemas/DailyPoint'
          description: Grafik harian (ANL-01/05).
      x-apidog-orders:
        - todayTotal
        - todayCount
        - last7DaysTotal
        - last7DaysCount
        - last30DaysTotal
        - transactionCount
        - avgAmount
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
