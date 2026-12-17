# ApplicationBankAccount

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
    ApplicationBankAccount:
      type: object
      description: >-
        Rekening pencairan BNI atas nama pemilik (BC-03). Nomor dimasking pada
        respons.
      properties:
        accountNumber:
          type: string
          description: Nomor rekening BNI (digit). Respons termasking.
          examples:
            - 1234****7890
        accountHolderName:
          type: string
      x-apidog-orders:
        - accountNumber
        - accountHolderName
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
