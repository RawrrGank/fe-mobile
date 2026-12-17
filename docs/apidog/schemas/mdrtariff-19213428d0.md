# MdrTariff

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
    MdrTariff:
      type: object
      required:
        - scale
        - effectiveFrom
      properties:
        scale:
          type: string
          enum:
            - MIKRO
            - KECIL
            - MENENGAH
          description: Skala usaha (QR-08).
        thresholdAmount:
          type: integer
          description: Batas nominal antara dua tarif.
        belowRate:
          type: number
          description: Tarif ≤ threshold (mis. 0).
        aboveRate:
          type: number
          description: Tarif > threshold (mis. 0.3 atau 0.7).
        effectiveFrom:
          type: string
          format: date
          description: Tanggal mulai berlaku (BC-41).
      x-apidog-orders:
        - scale
        - thresholdAmount
        - belowRate
        - aboveRate
        - effectiveFrom
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
