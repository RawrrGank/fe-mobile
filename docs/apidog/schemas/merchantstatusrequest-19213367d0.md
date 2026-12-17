# MerchantStatusRequest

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
    MerchantStatusRequest:
      type: object
      required:
        - status
      additionalProperties: false
      properties:
        status:
          $ref: '#/components/schemas/MerchantStatus'
        reason:
          type: string
          description: Alasan (dicatat di audit; BC-33).
      x-apidog-orders:
        - status
        - reason
      x-apidog-folder: ''
    MerchantStatus:
      type: string
      description: >-
        Status operasional merchant setelah APPROVED (BC-04). SUSPENDED hanya
        dari backoffice.
      enum:
        - ACTIVE
        - SUSPENDED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
