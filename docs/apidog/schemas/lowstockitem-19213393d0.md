# LowStockItem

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
    LowStockItem:
      type: object
      required:
        - productId
        - name
        - stockCurrent
      properties:
        productId:
          type: string
          format: uuid
        name:
          type: string
        stockCurrent:
          type: integer
        minStockThreshold:
          type: integer
      x-apidog-orders:
        - productId
        - name
        - stockCurrent
        - minStockThreshold
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
