# SuccessEnvelope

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
    SuccessEnvelope:
      type: object
      description: >-
        Envelope sukses untuk satu data. Endpoint domain menspesialisasi `data`
        dengan `allOf: [SuccessEnvelope, { properties: { data: <SchemaKhusus> }
        }]`.
      required:
        - data
      properties:
        data:
          type: string
      x-apidog-orders:
        - data
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
