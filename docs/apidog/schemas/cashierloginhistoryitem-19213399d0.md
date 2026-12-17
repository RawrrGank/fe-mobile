# CashierLoginHistoryItem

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
    CashierLoginHistoryItem:
      type: object
      properties:
        at:
          type: string
          format: date-time
        device:
          type: string
        ip:
          type: string
      x-apidog-orders:
        - at
        - device
        - ip
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
