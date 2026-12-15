# CashierLoginRequest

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
    CashierLoginRequest:
      type: object
      required:
        - username
        - password
      additionalProperties: false
      properties:
        username:
          type: string
          description: Username kasir (format kodemerchant.nama) (AUTH-08).
          examples:
            - a1b2.budi
        password:
          type: string
      x-apidog-orders:
        - username
        - password
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
