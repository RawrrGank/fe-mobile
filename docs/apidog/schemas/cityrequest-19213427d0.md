# CityRequest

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
    CityRequest:
      type: object
      required:
        - code
        - name
        - qrisLabel
      additionalProperties: false
      properties:
        code:
          type: string
        name:
          type: string
        qrisLabel:
          type: string
          maxLength: 15
      x-apidog-orders:
        - code
        - name
        - qrisLabel
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
