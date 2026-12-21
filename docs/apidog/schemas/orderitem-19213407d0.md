# OrderItem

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
    OrderItem:
      type: object
      required:
        - productId
        - name
        - sellPrice
        - quantity
        - total
      properties:
        productId:
          type: string
          format: uuid
        name:
          type: string
          description: Snapshot nama saat transaksi (BC-24).
        sellPrice:
          type: integer
          description: Snapshot harga jual (BC-24).
        costPrice:
          type: integer
          description: Snapshot harga modal (BC-24).
          nullable: true
        quantity:
          type: integer
        unit:
          type: string
        total:
          type: integer
      x-apidog-orders:
        - productId
        - name
        - sellPrice
        - costPrice
        - quantity
        - unit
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
