# BusinessTypeRequest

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
    BusinessTypeRequest:
      type: object
      required:
        - code
        - name
        - mcc
      additionalProperties: false
      properties:
        code:
          type: string
        name:
          type: string
        mcc:
          type: string
      x-apidog-orders:
        - code
        - name
        - mcc
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
