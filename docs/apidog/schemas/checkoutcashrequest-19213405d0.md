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
    CheckoutOutletId:
      type: string
      format: uuid
      description: >-
        Outlet transaksi (BC-48). OWNER: kosong = outlet utama. CASHIER: selalu
        outlet dari token, nilai ini diabaikan. Outlet INACTIVE → 409
        OUTLET_INACTIVE; outlet bukan milik merchant → 404 OUTLET_NOT_FOUND.
      x-apidog-folder: ''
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
        outletId:
          $ref: '#/components/schemas/CheckoutOutletId'
      x-apidog-orders:
        - items
        - cashReceived
        - discount
        - orderNote
        - outletId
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
  - url: ''
    description: Prod
security: []

```
