# OtpVerifyRequest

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
    OtpVerifyRequest:
      type: object
      required:
        - email
        - otp
        - purpose
      additionalProperties: false
      properties:
        email:
          type: string
          format: email
        otp:
          type: string
          pattern: ^[0-9]{6}$
          examples:
            - '123456'
        purpose:
          $ref: '#/components/schemas/OtpPurpose'
      x-apidog-orders:
        - email
        - otp
        - purpose
      x-apidog-folder: ''
    OtpPurpose:
      type: string
      description: Tujuan OTP (AUTH-02/04).
      enum:
        - REGISTRATION
        - PASSWORD_RESET
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
