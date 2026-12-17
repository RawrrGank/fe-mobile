# RegisterResult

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
    RegisterResult:
      type: object
      required:
        - userId
        - otpRequired
      properties:
        userId:
          type: string
          format: uuid
        otpRequired:
          type: boolean
          const: true
          description: OTP REGISTRATION dikirim ke email (AUTH-02).
      x-apidog-orders:
        - userId
        - otpRequired
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
