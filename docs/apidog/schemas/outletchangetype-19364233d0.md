# OutletChangeType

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
    OutletChangeType:
      type: string
      description: >-
        Jenis perubahan outlet yang wajib dikonfirmasi OTP email (OUT-03..07,
        BC-53).
      enum:
        - CREATE
        - UPDATE
        - CHANGE_ACCOUNT
        - DEACTIVATE
        - ACTIVATE
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
