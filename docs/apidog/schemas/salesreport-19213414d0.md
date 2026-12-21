# SalesReport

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
    OutletSalesItem:
      type: object
      required:
        - outlet
        - netSales
        - transactionCount
      properties:
        outlet: &ref_0
          $ref: '#/components/schemas/OutletRef'
        netSales:
          type: integer
        transactionCount:
          type: integer
      x-apidog-orders:
        - outlet
        - netSales
        - transactionCount
      x-apidog-folder: ''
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
    SalesReport:
      type: object
      properties:
        dateFrom:
          type: string
          format: date
        dateTo:
          type: string
          format: date
        grossSales:
          type: integer
          description: Sebelum diskon.
        discount:
          type: integer
        netSales:
          type: integer
        refundTotal:
          type: integer
        transactionCount:
          type: integer
        cashTotal:
          type: integer
        qrisTotal:
          type: integer
        externalQrisTotal:
          type: integer
          description: >-
            QRIS luar kasir (statis, Terima Pembayaran); tidak dijumlah ke total
            (POS-08).
        topProducts:
          type: array
          items:
            $ref: '#/components/schemas/TopProduct'
        grossProfit:
          type: integer
          description: Net − modal bila costPrice terisi (POS-11).
          nullable: true
        outlet:
          description: Outlet yang difilter; null = semua outlet.
          oneOf:
            - *ref_0
            - type: 'null'
        byOutlet:
          type: array
          description: >-
            Rincian per outlet, hanya saat semua outlet (tanpa `outletId`); null
            bila difilter satu outlet (POS-08 v2.2).
          items:
            $ref: '#/components/schemas/OutletSalesItem'
          nullable: true
      x-apidog-orders:
        - dateFrom
        - dateTo
        - grossSales
        - discount
        - netSales
        - refundTotal
        - transactionCount
        - cashTotal
        - qrisTotal
        - externalQrisTotal
        - topProducts
        - grossProfit
        - outlet
        - byOutlet
      x-apidog-folder: ''
    TopProduct:
      type: object
      properties:
        productId:
          type: string
          format: uuid
        name:
          type: string
        quantity:
          type: integer
        total:
          type: integer
      x-apidog-orders:
        - productId
        - name
        - quantity
        - total
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
