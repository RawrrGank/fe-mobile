# OutletCashier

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
    OutletCashier:
      type: object
      required:
        - id
        - name
        - username
        - active
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        username:
          type: string
        active:
          type: boolean
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - id
        - name
        - username
        - active
        - lastLoginAt
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
