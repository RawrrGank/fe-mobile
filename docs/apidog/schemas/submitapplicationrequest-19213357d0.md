# SubmitApplicationRequest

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
    SubmitApplicationRequest:
      type: object
      required:
        - agreeTerms
        - agreeDataPrivacy
      additionalProperties: false
      properties:
        agreeTerms:
          type: boolean
          description: Wajib true (BC-11).
        agreeDataPrivacy:
          type: boolean
          description: Wajib true (BC-11).
        termsVersion:
          type: string
        privacyVersion:
          type: string
      x-apidog-orders:
        - agreeTerms
        - agreeDataPrivacy
        - termsVersion
        - privacyVersion
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
