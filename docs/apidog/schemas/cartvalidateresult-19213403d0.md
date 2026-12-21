# CartValidateResult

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
    CartValidateResult:
      type: object
      required:
        - valid
        - lines
      properties:
        valid:
          type: boolean
        lines:
          type: array
          items:
            $ref: '#/components/schemas/CartLineCheck'
      x-apidog-orders:
        - valid
        - lines
      x-apidog-folder: ''
    CartLineCheck:
      type: object
      properties:
        productId:
          type: string
          format: uuid
        name:
          type: string
        sellPrice:
          type: integer
        requested:
          type: integer
        available:
          type: integer
          description: Stok dikurangi reservasi order QRIS PENDING (POS-03/04).
        ok:
          type: boolean
        reason:
          type: string
          description: Mis. INSUFFICIENT_STOCK / PRODUCT_INACTIVE / PRICE_CHANGED.
          nullable: true
      x-apidog-orders:
        - productId
        - name
        - sellPrice
        - requested
        - available
        - ok
        - reason
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
