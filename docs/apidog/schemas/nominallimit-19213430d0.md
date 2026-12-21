# NominalLimit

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
    NominalLimit:
      type: object
      properties:
        min:
          type: integer
          examples:
            - 1
        max:
          type: integer
          examples:
            - 10000000
      x-apidog-orders:
        - min
        - max
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
