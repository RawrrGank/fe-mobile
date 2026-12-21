# OtpResendRequest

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
    OtpResendRequest:
      type: object
      required:
        - email
        - purpose
      additionalProperties: false
      properties:
        email:
          type: string
          format: email
        purpose:
          $ref: '#/components/schemas/OtpPurpose'
      x-apidog-orders:
        - email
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
