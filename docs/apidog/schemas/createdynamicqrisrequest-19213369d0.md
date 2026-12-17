# CreateDynamicQrisRequest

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
    CreateDynamicQrisRequest:
      type: object
      required:
        - amount
      additionalProperties: false
      properties:
        amount:
          type: integer
          minimum: 1
          maximum: 10000000
          description: Nominal rupiah bulat (BC-15/37).
        note:
          type: string
        outletId:
          type: string
          format: uuid
          description: >-
            Outlet penerima (BC-48). Kosong = outlet utama. Outlet INACTIVE →
            409 OUTLET_INACTIVE.
      x-apidog-orders:
        - amount
        - note
        - outletId
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
