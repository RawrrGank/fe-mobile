# SettlementPaymentItem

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
    SettlementPaymentItem:
      type: object
      required:
        - paymentId
        - source
        - amount
        - mdrAmount
        - netAmount
      properties:
        paymentId:
          type: string
          format: uuid
        source:
          $ref: '#/components/schemas/PaymentSource'
        amount:
          type: integer
        mdrAmount:
          type: integer
        netAmount:
          type: integer
        referenceNo:
          type: string
          nullable: true
        paidAt:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - paymentId
        - source
        - amount
        - mdrAmount
        - netAmount
        - referenceNo
        - paidAt
      x-apidog-folder: ''
    PaymentSource:
      type: string
      description: >-
        REKONSILIASI (baru): sumber pembayaran (BC-12/13). STATIC_QRIS &
        TERIMA_PEMBAYARAN tidak pernah jadi order; POS menautkan pembayaran ke
        order.
      enum:
        - STATIC_QRIS
        - TERIMA_PEMBAYARAN
        - POS
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
