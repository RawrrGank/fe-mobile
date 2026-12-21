# OutletChangeConfirmRequest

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
    OutletChangeConfirmRequest:
      type: object
      required:
        - otp
      additionalProperties: false
      properties:
        otp:
          type: string
          pattern: ^[0-9]{6}$
          examples:
            - '123456'
      x-apidog-orders:
        - otp
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
