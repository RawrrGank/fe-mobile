# SettlementListItem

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
    SettlementListItem:
      type: object
      required:
        - id
        - merchantId
        - status
        - periodStart
        - periodEnd
        - transactionCount
        - grossAmount
        - mdrAmount
        - netAmount
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        merchantId:
          type: string
          format: uuid
        merchantName:
          type: string
        status:
          $ref: '#/components/schemas/SettlementStatus'
        periodStart:
          type: string
          format: date-time
          description: Awal siklus (siklus sebelumnya / merchant aktif).
        periodEnd:
          type: string
          format: date-time
          description: Waktu proses (batas pembayaran yang dicakup).
        transactionCount:
          type: integer
        grossAmount:
          type: integer
        mdrAmount:
          type: integer
        netAmount:
          type: integer
          description: grossAmount − mdrAmount (STL-02).
        accountNumberMasked:
          type: string
          examples:
            - 1234**7890
          nullable: true
        accountHolderName:
          type: string
          nullable: true
        failureReason:
          type: string
          description: Terisi bila FAILED (STL-03).
          nullable: true
        createdAt:
          type: string
          format: date-time
          description: Waktu settlement diproses.
      x-apidog-orders:
        - id
        - merchantId
        - merchantName
        - status
        - periodStart
        - periodEnd
        - transactionCount
        - grossAmount
        - mdrAmount
        - netAmount
        - accountNumberMasked
        - accountHolderName
        - failureReason
        - createdAt
      x-apidog-folder: ''
    SettlementStatus:
      type: string
      description: >-
        Status settlement simulasi (STL-02/03). SUCCESS = dana bersih
        dikreditkan ke rekening simulasi; FAILED = rekening tidak ada/nonaktif,
        pembayaran tetap belum disettle dan ikut siklus berikutnya.
      enum:
        - SUCCESS
        - FAILED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
