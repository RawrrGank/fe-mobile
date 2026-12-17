# OutletChangeAccountData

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
    OutletChangeAccountData:
      type: object
      required:
        - settlementAccountId
      additionalProperties: false
      properties:
        settlementAccountId:
          type: string
          format: uuid
          description: Rekening baru (OUT-05); berlaku sejak dikonfirmasi (BC-52).
      x-apidog-orders:
        - settlementAccountId
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
