# BusinessType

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
    BusinessType:
      type: object
      required:
        - code
        - name
        - mcc
      properties:
        code:
          type: string
        name:
          type: string
        mcc:
          type: string
          description: Merchant Category Code (ISO 18245).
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
