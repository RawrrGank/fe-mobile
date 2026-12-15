# OrderListItem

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
    OrderListItem:
      type: object
      required:
        - id
        - orderNumber
        - status
        - method
        - netTotal
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        orderNumber:
          type: string
        status:
          $ref: '#/components/schemas/OrderStatus'
        method:
          $ref: '#/components/schemas/PaymentMethod'
        netTotal:
          type: integer
        cashierName:
          type: string
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - orderNumber
        - status
        - method
        - netTotal
        - cashierName
        - createdAt
      x-apidog-folder: ''
    OrderStatus:
      type: string
      description: >-
        Status order POS (BC-22). Tunai→PAID; QRIS
        PENDING→{PAID,EXPIRED,CANCELLED}; PAID→REFUNDED.
      enum:
        - PENDING
        - PAID
        - EXPIRED
        - CANCELLED
        - REFUNDED
      x-apidog-folder: ''
    PaymentMethod:
      type: string
      description: Metode bayar. CASH hanya pada order POS; QRIS pada semua sumber.
      enum:
        - CASH
        - QRIS
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
