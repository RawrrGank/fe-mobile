# OutletChangeStatusRequest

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
    OutletChangeStatusRequest:
      type: object
      description: DEACTIVATE / ACTIVATE (OUT-06), tanpa `data`.
      required:
        - type
        - outletId
      additionalProperties: false
      properties:
        type:
          type: string
          enum:
            - DEACTIVATE
            - ACTIVATE
        outletId:
          type: string
          format: uuid
      x-apidog-orders:
        - type
        - outletId
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
