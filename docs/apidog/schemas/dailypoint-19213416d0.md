# DailyPoint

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
    DailyPoint:
      type: object
      properties:
        date:
          type: string
          format: date
        total:
          type: integer
        count:
          type: integer
      x-apidog-orders:
        - date
        - total
        - count
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
