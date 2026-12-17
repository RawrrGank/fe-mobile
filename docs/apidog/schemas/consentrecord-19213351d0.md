# ConsentRecord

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
    ConsentRecord:
      type: object
      description: >-
        Dua persetujuan terpisah (UU PDP) dicatat beserta waktu & versi (ONB-04,
        BC-11).
      properties:
        agreeTerms:
          type: boolean
        agreeDataPrivacy:
          type: boolean
        termsVersion:
          type: string
          nullable: true
        privacyVersion:
          type: string
          nullable: true
        agreedAt:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - agreeTerms
        - agreeDataPrivacy
        - termsVersion
        - privacyVersion
        - agreedAt
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
