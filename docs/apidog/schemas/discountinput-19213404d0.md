# DiscountInput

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
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
