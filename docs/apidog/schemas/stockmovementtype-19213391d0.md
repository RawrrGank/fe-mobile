# StockMovementType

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
    StockMovementType:
      type: string
      description: >-
        REKONSILIASI: boilerplate `{IN,SALE,RESERVE,RELEASE,ADJUSTMENT}` → PRD
        (PRD-05). `RESERVE` dibuang (reservasi QRIS dihitung via order PENDING,
        bukan baris history); `REFUND` ditambah.
      enum:
        - IN
        - SALE
        - ADJUSTMENT
        - RELEASE
        - REFUND
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
