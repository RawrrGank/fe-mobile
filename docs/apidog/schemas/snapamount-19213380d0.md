# SnapAmount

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
    SnapAmount:
      type: object
      properties:
        value:
          type: string
          description: Desimal 2 angka; disimpan rupiah bulat (BC-15).
          examples:
            - '10000.00'
        currency:
          type: string
          const: IDR
      x-apidog-orders:
        - value
        - currency
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
