# Settlement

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
    OutletRef:
      type: object
      description: >-
        Ringkasan outlet yang ditempelkan di item lain (pembayaran, order,
        settlement, kasir).
      required:
        - id
        - code
        - name
      properties:
        id:
          type: string
          format: uuid
        code:
          type: string
          description: >-
            Kode outlet `<kode merchant>-NN`, immutable & tak dipakai ulang
            (BC-49).
          examples:
            - k7q2-01
        name:
          type: string
          examples:
            - Kopi Senja Tebet
      x-apidog-orders:
        - id
        - code
        - name
      x-apidog-folder: ''
    Settlement:
      allOf:
        - $ref: '#/components/schemas/SettlementListItem'
        - type: object
          required:
            - payments
          properties:
            payments:
              type: array
              description: Pembayaran yang dicakup (kosong untuk FAILED).
              items:
                $ref: '#/components/schemas/SettlementPaymentItem'
          x-apidog-orders:
            - payments
      x-apidog-folder: ''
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
        outlet:
          $ref: '#/components/schemas/OutletRef'
          description: Satu settlement per outlet per siklus (STL-02 v2.2).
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
        - outlet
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
