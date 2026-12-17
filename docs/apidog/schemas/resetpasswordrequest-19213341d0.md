# ResetPasswordRequest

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
    ResetPasswordRequest:
      type: object
      required:
        - email
        - otp
        - newPassword
      additionalProperties: false
      properties:
        email:
          type: string
          format: email
        otp:
          type: string
          pattern: ^[0-9]{6}$
        newPassword:
          type: string
          minLength: 8
      x-apidog-orders:
        - email
        - otp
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
