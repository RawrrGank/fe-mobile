# SimAccountListItem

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
    SimAccountListItem:
      type: object
      required:
        - id
        - accountNumber
        - holderName
        - username
        - balance
        - status
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        accountNumber:
          type: string
        holderName:
          type: string
        username:
          type: string
        phone:
          type: string
          description: Nomor HP terdaftar di rekening (ONB-13).
          nullable: true
        balance:
          type: integer
        status:
          $ref: '#/components/schemas/SimAccountStatus'
        merchantName:
          type: string
          description: Nama usaha merchant yang memakai rekening ini.
          nullable: true
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - accountNumber
        - holderName
        - username
        - phone
        - balance
        - status
        - merchantName
        - createdAt
      x-apidog-folder: ''
    SimAccountStatus:
      type: string
      description: >-
        Status rekening simulasi wondr (SIM-03). INACTIVE tidak bisa dipakai
        onboarding, tidak menerima settlement, nasabah tidak bisa login.
      enum:
        - ACTIVE
        - INACTIVE
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
