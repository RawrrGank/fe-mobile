# CashierSalesReportItem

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
    CashierSalesReportItem:
      type: object
      description: >-
        Satu baris per (kasir, outlet): angka dihitung dari outlet tempat order
        dibuat, sehingga kasir yang dipindah bisa muncul di dua outlet (POS-12
        v2.2). OWNER yang bertransaksi tampil dengan `cashierId` null.
      properties:
        cashierId:
          type: string
          format: uuid
          nullable: true
        cashierName:
          type: string
        netSales:
          type: integer
        transactionCount:
          type: integer
        cashTotal:
          type: integer
        outlet:
          $ref: '#/components/schemas/OutletRef'
      x-apidog-orders:
        - cashierId
        - cashierName
        - netSales
        - transactionCount
        - cashTotal
        - outlet
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
