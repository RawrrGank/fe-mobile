# ApplicationSummaryItem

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
