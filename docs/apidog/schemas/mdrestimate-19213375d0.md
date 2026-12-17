# MdrEstimate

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
    MdrEstimate:
      type: object
      properties:
        tariffPercent:
          type: number
          description: Tarif MDR berlaku pada tanggal transaksi (QR-08).
        mdrAmount:
          type: integer
        netAmount:
          type: integer
          description: Nominal dikurangi MDR.
      x-apidog-orders:
        - tariffPercent
        - mdrAmount
        - netAmount
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
