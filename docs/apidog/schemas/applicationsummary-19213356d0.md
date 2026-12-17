# ApplicationSummary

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
    ApplicationSummary:
      type: object
      required:
        - complete
        - missing
      properties:
        complete:
          type: boolean
        missing:
          type: array
          items:
            $ref: '#/components/schemas/ApplicationSummaryItem'
      x-apidog-orders:
        - complete
        - missing
      x-apidog-folder: ''
    ApplicationSummaryItem:
      type: object
      properties:
        section:
          type: string
          examples:
            - business
        field:
          type: string
          examples:
            - displayNameQris
        message:
          type: string
          examples:
            - Belum diisi.
      x-apidog-orders:
        - section
        - field
        - message
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
