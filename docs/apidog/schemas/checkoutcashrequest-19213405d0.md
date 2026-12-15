# CheckoutCashRequest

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
    CheckoutCashRequest:
      type: object
      required:
        - items
        - cashReceived
      additionalProperties: false
      properties:
        items:
          type: array
          minItems: 1
          items:
            $ref: '#/components/schemas/CartItemInput'
        cashReceived:
          type: integer
          minimum: 0
          description: ≥ total (CASH_INSUFFICIENT bila kurang) (POS-03).
        discount:
          $ref: '#/components/schemas/DiscountInput'
        orderNote:
          type: string
      x-apidog-orders:
        - items
        - cashReceived
        - discount
        - orderNote
      x-apidog-folder: ''
    DiscountInput:
      type: object
      required:
        - type
        - value
      additionalProperties: false
      description: Diskon per transaksi (POS-09). Tak boleh membuat total negatif.
      properties:
        type:
          type: string
          enum:
            - NOMINAL
            - PERCENT
        value:
          type: integer
          minimum: 0
      x-apidog-orders:
        - type
        - value
      x-apidog-folder: ''
    CartItemInput:
      type: object
      required:
        - productId
        - quantity
      additionalProperties: false
      properties:
        productId:
          type: string
          format: uuid
        quantity:
          type: integer
          minimum: 1
        note:
          type: string
      x-apidog-orders:
        - productId
        - quantity
        - note
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
