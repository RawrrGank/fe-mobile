# StockHistoryItem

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
    StockHistoryItem:
      type: object
      required:
        - id
        - type
        - quantity
        - stockBefore
        - stockAfter
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        type:
          $ref: '#/components/schemas/StockMovementType'
        quantity:
          type: integer
        stockBefore:
          type: integer
        stockAfter:
          type: integer
        actor:
          type: string
          description: user_id atau "sistem".
        note:
          type: string
          nullable: true
        orderId:
          type: string
          format: uuid
          nullable: true
        outlet:
          description: >-
            Outlet tempat stok berubah; `stockBefore`/`stockAfter` adalah stok
            outlet ini. null hanya untuk data lama tanpa outlet.
          oneOf:
            - $ref: '#/components/schemas/OutletRef'
            - type: 'null'
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - type
        - quantity
        - stockBefore
        - stockAfter
        - actor
        - note
        - orderId
        - outlet
        - createdAt
      x-apidog-folder: ''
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
