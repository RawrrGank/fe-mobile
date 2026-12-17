# SettlementRunRequest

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
    SettlementRunRequest:
      type: object
      additionalProperties: false
      properties:
        merchantId:
          type: string
          format: uuid
          description: >-
            Kosong = semua merchant ACTIVE. Selalu memproses semua outlet
            merchant (STL-05 v2.2).
      x-apidog-orders:
        - merchantId
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
