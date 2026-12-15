# CashierCreateResult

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
    CashierCreateResult:
      type: object
      required:
        - cashier
        - initialPassword
      properties:
        cashier:
          $ref: '#/components/schemas/Cashier'
        initialPassword:
          type: string
          description: >-
            Password awal, wajib diganti saat kasir pertama login (AUTH-05).
            Ditampilkan sekali.
      x-apidog-orders:
        - cashier
        - initialPassword
      x-apidog-folder: ''
    Cashier:
      type: object
      required:
        - id
        - name
        - username
        - active
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        username:
          type: string
          description: kodemerchant.nama, unik global, immutable (AUTH-05, CSH-02).
        active:
          type: boolean
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - name
        - username
        - active
        - lastLoginAt
        - createdAt
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
