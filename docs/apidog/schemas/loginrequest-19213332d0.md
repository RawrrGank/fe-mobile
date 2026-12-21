# LoginRequest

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
    LoginRequest:
      type: object
      required:
        - identifier
        - password
      additionalProperties: false
      properties:
        identifier:
          type: string
          description: Email atau nomor HP OWNER (AUTH-07).
          examples:
            - budi@contoh.id
        password:
          type: string
          examples:
            - rahasia123
      x-apidog-orders:
        - identifier
        - password
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
