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
    CashierSalesReportItem:
      type: object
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
      x-apidog-orders:
        - cashierId
        - cashierName
        - netSales
        - transactionCount
        - cashTotal
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
