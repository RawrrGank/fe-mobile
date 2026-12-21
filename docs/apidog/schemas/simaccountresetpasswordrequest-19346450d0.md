# SimAccountResetPasswordRequest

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
    SimAccountResetPasswordRequest:
      type: object
      required:
        - newPassword
      additionalProperties: false
      properties:
        newPassword:
          type: string
          minLength: 8
          maxLength: 128
          description: Wajib diganti nasabah saat login berikutnya.
      x-apidog-orders:
        - newPassword
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
