# ApplicationDocument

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
    ApplicationDocument:
      type: object
      required:
        - id
        - type
        - reviewStatus
      properties:
        id:
          type: string
          format: uuid
        type:
          $ref: '#/components/schemas/DocumentType'
        fileName:
          type: string
        contentType:
          type: string
          examples:
            - image/jpeg
        sizeBytes:
          type: integer
        uploadedAt:
          type: string
          format: date-time
        reviewStatus:
          $ref: '#/components/schemas/DocumentReviewStatus'
        reviewNote:
          type: string
          description: Catatan verifikator (saat INVALID/NEED_REVISION).
          nullable: true
      x-apidog-orders:
        - id
        - type
        - fileName
        - contentType
        - sizeBytes
        - uploadedAt
        - reviewStatus
        - reviewNote
      x-apidog-folder: ''
    DocumentReviewStatus:
      type: string
      description: Hasil review berkas oleh verifikator.
      enum:
        - PENDING
        - VALID
        - INVALID
      x-apidog-folder: ''
    DocumentType:
      type: string
      description: Jenis berkas KYC/KYB (ONB-03).
      enum:
        - KTP
        - SELFIE_KTP
        - NPWP
        - NIB
        - STORE_FRONT
        - PRODUCT_PHOTO
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
