# BankAccountCheckRequest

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
    BankAccountCheckRequest:
      type: object
      required:
        - accountNumber
        - phone
      additionalProperties: false
      properties:
        accountNumber:
          type: string
          pattern: ^[0-9]{6,20}$
          description: Nomor rekening wondr yang akan dipakai sebagai rekening pencairan.
        phone:
          type: string
          pattern: ^08[0-9]{8,13}$
          description: Nomor HP calon merchant (format 08…).
      x-apidog-orders:
        - accountNumber
        - phone
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
