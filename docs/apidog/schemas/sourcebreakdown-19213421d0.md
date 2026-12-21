# SourceBreakdown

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
    SourceBreakdown:
      type: object
      description: >-
        Rincian per sumber (ANL-04). Hanya QRIS SUCCESS; pembayaran TUNAI di POS
        tidak dihitung (POS-03).
      properties:
        staticQris: &ref_0
          $ref: '#/components/schemas/SourceAmount'
        receivePayment: *ref_0
        pos: *ref_0
      x-apidog-orders:
        - staticQris
        - receivePayment
        - pos
      x-apidog-folder: ''
    SourceAmount:
      type: object
      properties:
        total:
          type: integer
        count:
          type: integer
      x-apidog-orders:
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
