# MerchantListItem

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
    MerchantListItem:
      type: object
      required:
        - id
        - status
      properties:
        id:
          type: string
          format: uuid
        merchantCode:
          type: string
        businessName:
          type: string
        status:
          $ref: '#/components/schemas/MerchantStatus'
        posActive:
          type: boolean
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - merchantCode
        - businessName
        - status
        - posActive
        - createdAt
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
