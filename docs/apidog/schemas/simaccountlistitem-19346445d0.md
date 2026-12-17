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
    SimAccountOutletUsage:
      type: object
      required:
        - merchantName
        - outletName
        - outletCode
      properties:
        merchantName:
          type: string
        outletName:
          type: string
        outletCode:
          type: string
          examples:
            - k7q2-01
      x-apidog-orders:
        - merchantName
        - outletName
        - outletCode
      x-apidog-folder: ''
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
        nik:
          type: string
          description: >-
            NIK KTP nasabah, selalu termasking (BC-32). null = rekening lama
            tanpa data KTP.
          examples:
            - 3201********0001
          nullable: true
        balance:
          type: integer
        status:
          $ref: '#/components/schemas/SimAccountStatus'
        merchantName:
          type: string
          description: Nama usaha merchant yang memakai rekening ini.
          nullable: true
        userId:
          type: string
          format: uuid
          description: Nasabah pemilik rekening (v2.2).
        usedBy:
          type: array
          description: >-
            Outlet yang memakai rekening ini sebagai rekening pencairan (BC-45
            v2.2); kosong bila belum dipakai.
          items:
            $ref: '#/components/schemas/SimAccountOutletUsage'
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - accountNumber
        - holderName
        - username
        - phone
        - nik
        - balance
        - status
        - merchantName
        - userId
        - usedBy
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
