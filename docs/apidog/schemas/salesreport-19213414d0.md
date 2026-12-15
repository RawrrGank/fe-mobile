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
security: []

```
