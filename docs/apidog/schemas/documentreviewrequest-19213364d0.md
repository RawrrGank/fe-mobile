# DocumentReviewRequest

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
    DocumentReviewRequest:
      type: object
      required:
        - reviewStatus
      additionalProperties: false
      properties:
        reviewStatus:
          type: string
          enum:
            - VALID
            - INVALID
        note:
          type: string
          description: Wajib bila INVALID.
      x-apidog-orders:
        - reviewStatus
        - note
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
