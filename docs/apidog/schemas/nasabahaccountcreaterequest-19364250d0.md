# NasabahAccountCreateRequest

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
    NasabahAccountCreateRequest:
      type: object
      description: >-
        Tambah rekening untuk nasabah yang sudah ada (SIM-06). Nama pemegang
        mengikuti nama nasabah.
      additionalProperties: false
      properties:
        accountNumber:
          type: string
          pattern: ^[0-9]{10}$
          description: >-
            Opsional; kosong = dibuat otomatis. Unik (409
            ACCOUNT_NUMBER_ALREADY_USED).
        initialBalance:
          type: integer
          minimum: 0
          maximum: 1000000000000
          default: 0
          description: Saldo awal (mutasi OPENING_BALANCE).
      x-apidog-orders:
        - accountNumber
        - initialBalance
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
