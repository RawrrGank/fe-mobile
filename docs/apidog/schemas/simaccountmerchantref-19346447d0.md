# SimAccountMerchantRef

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
    SimAccountMerchantRef:
      type: object
      description: Merchant yang memakai rekening ini sebagai rekening pencairan (BC-45).
      required:
        - id
        - businessName
      properties:
        id:
          type: string
          format: uuid
        businessName:
          type: string
        merchantCode:
          type: string
          nullable: true
        status:
          $ref: '#/components/schemas/MerchantStatus'
      x-apidog-orders:
        - id
        - businessName
        - merchantCode
        - status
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
