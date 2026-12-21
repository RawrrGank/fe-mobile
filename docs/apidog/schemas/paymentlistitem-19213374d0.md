# PaymentListItem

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
    PaymentListItem:
      type: object
      required:
        - id
        - source
        - amount
        - status
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        source:
          $ref: '#/components/schemas/PaymentSource'
        method:
          $ref: '#/components/schemas/PaymentMethod'
        amount:
          type: integer
        status:
          $ref: '#/components/schemas/PaymentStatus'
        createdAt:
          type: string
          format: date-time
        outlet:
          $ref: '#/components/schemas/OutletRef'
      x-apidog-orders:
        - id
        - source
        - method
        - amount
        - status
        - createdAt
        - outlet
      x-apidog-folder: ''
    PaymentMethod:
      type: string
      description: Metode bayar. CASH hanya pada order POS; QRIS pada semua sumber.
      enum:
        - CASH
        - QRIS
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
    PaymentStatus:
      type: string
      description: >-
        REKONSILIASI: boilerplate `{PENDING,SUCCESS,FAILED,EXPIRED}` → PRD
        (BC-40). `FAILED` dibuang (callback gagal QR-15 = log-only, bukan
        status). Hanya SUCCESS dihitung di dashboard/analitik/mutasi default.
      enum:
        - PENDING
        - SUCCESS
        - EXPIRED
        - CANCELLED
        - NEEDS_REVIEW
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
