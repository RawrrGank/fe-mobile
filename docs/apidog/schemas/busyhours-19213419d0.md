# BusyHours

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
    BusyHours:
      type: object
      properties:
        hours:
          type: array
          items:
            $ref: '#/components/schemas/HourBucket'
          description: Distribusi 7 hari (ANL-02).
      x-apidog-orders:
        - hours
      x-apidog-folder: ''
    HourBucket:
      type: object
      properties:
        hour:
          type: integer
          minimum: 0
          maximum: 23
        count:
          type: integer
      x-apidog-orders:
        - hour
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
