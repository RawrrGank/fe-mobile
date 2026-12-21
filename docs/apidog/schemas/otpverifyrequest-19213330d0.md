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
      description: >-
        Tujuan OTP untuk endpoint `/auth/otp/*` (AUTH-02/04). OTP perubahan
        outlet (OUT-07) TIDAK memakai enum ini: OTP-nya terikat ke `changeId`
        dan hanya diverifikasi lewat `POST /outlets/changes/{changeId}/confirm`.
      enum:
        - REGISTRATION
        - PASSWORD_RESET
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
