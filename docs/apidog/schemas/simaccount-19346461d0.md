# SimAccount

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
    SimAccount:
      type: object
      description: >-
        Rekening simulasi milik nasabah yang login (SIM-04). Nomor rekening utuh
        (BC-46).
      required:
        - id
        - accountNumber
        - holderName
        - balance
        - status
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        accountNumber:
          type: string
          examples:
            - '1234567890'
        holderName:
          type: string
        balance:
          type: integer
          description: Saldo rupiah bulat (BC-15).
        status:
          $ref: '#/components/schemas/SimAccountStatus'
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - accountNumber
        - holderName
        - balance
        - status
        - createdAt
      x-apidog-folder: ''
    SimAccountStatus:
      type: string
      description: >-
        Status rekening simulasi wondr (SIM-03). INACTIVE tidak bisa dipakai
        onboarding dan tidak menerima settlement; login nasabah tidak
        terpengaruh (SIM-03 v2.2).
      enum:
        - ACTIVE
        - INACTIVE
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
