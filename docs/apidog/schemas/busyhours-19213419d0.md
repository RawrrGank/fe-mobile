# BusyHours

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
    BusyHours:
      type: object
      properties:
        dateFrom:
          type: string
          format: date
          description: Awal rentang yang dipakai (WIB, inklusif).
        dateTo:
          type: string
          format: date
          description: Akhir rentang yang dipakai (WIB, inklusif).
        hours:
          type: array
          items:
            $ref: '#/components/schemas/HourBucket'
          description: >-
            Selalu 24 bucket jam WIB 0..23 (ANL-02). Hanya QRIS SUCCESS; tunai
            tidak dihitung.
      x-apidog-orders:
        - dateFrom
        - dateTo
        - hours
      x-apidog-folder: ''
    HourBucket:
      type: object
      properties:
        hour:
          type: integer
          minimum: 0
          maximum: 23
        count:
          type: integer
      x-apidog-orders:
        - hour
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
