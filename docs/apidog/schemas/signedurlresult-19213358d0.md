# SignedUrlResult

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
    SignedUrlResult:
      type: object
      required:
        - url
        - expiresAt
      properties:
        url:
          type: string
          format: uri
          description: Signed URL privat, berlaku 5 menit (BC-32, ONB-11).
        expiresAt:
          type: string
          format: date-time
      x-apidog-orders:
        - url
        - expiresAt
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
