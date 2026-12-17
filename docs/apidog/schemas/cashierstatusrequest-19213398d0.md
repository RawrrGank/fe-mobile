# CashierStatusRequest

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
    CashierStatusRequest:
      type: object
      required:
        - active
      additionalProperties: false
      properties:
        active:
          type: boolean
          description: >-
            Nonaktif = tak bisa login, sesi dicabut; username tetap tak bisa
            dipakai ulang (CSH-03).
      x-apidog-orders:
        - active
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
