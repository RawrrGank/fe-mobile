# ProductUpdateRequest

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
    ProductUpdateRequest:
      type: object
      minProperties: 1
      additionalProperties: false
      properties:
        categoryId:
          type: string
          format: uuid
        name:
          type: string
          minLength: 1
          maxLength: 150
          pattern: \S
        sku:
          type: string
          maxLength: 50
          nullable: true
        sellPrice:
          type: integer
          minimum: 1
          maximum: 999999999999
        costPrice:
          type: integer
          minimum: 0
          maximum: 999999999999
          nullable: true
        unit:
          type: string
          minLength: 1
          maxLength: 20
          pattern: \S
        description:
          type: string
          maxLength: 1000
          nullable: true
        unlimitedStock:
          type: boolean
        minStockThreshold:
          type: integer
          minimum: 0
          maximum: 9999999999
          nullable: true
      x-apidog-orders:
        - categoryId
        - name
        - sku
        - sellPrice
        - costPrice
        - unit
        - description
        - unlimitedStock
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
