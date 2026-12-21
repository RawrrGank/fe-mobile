# SimAccountAdmin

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
    SimAccountAdmin:
      type: object
      description: Detail rekening simulasi untuk SUPER_ADMIN (SIM-02).
      required:
        - id
        - userId
        - accountNumber
        - holderName
        - username
        - balance
        - status
        - mustChangePassword
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        userId:
          type: string
          format: uuid
          description: Akun NASABAH pemilik rekening.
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
        address:
          type: string
          description: Alamat sesuai KTP nasabah (SIM-01).
          nullable: true
        balance:
          type: integer
        status:
          $ref: '#/components/schemas/SimAccountStatus'
        mustChangePassword:
          type: boolean
        merchant:
          oneOf:
            - $ref: '#/components/schemas/SimAccountMerchantRef'
            - type: 'null'
        usedBy:
          type: array
          description: Outlet yang memakai rekening ini (SIM-02 v2.2).
          items:
            $ref: '#/components/schemas/SimAccountOutletUsage'
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - userId
        - accountNumber
        - holderName
        - username
        - phone
        - nik
        - address
        - balance
        - status
        - mustChangePassword
        - merchant
        - usedBy
        - lastLoginAt
        - createdAt
        - updatedAt
      x-apidog-folder: ''
    SimAccountMerchantRef:
      type: object
      description: Merchant yang memakai rekening ini sebagai rekening pencairan (BC-45).
      required:
        - id
        - businessName
      properties:
        id:
          type: string
          format: uuid
        businessName:
          type: string
        merchantCode:
          type: string
          nullable: true
        status:
          $ref: '#/components/schemas/MerchantStatus'
      x-apidog-orders:
        - id
        - businessName
        - merchantCode
        - status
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
    MerchantStatus:
      type: string
      description: >-
        Status operasional merchant setelah APPROVED (BC-04). SUSPENDED hanya
        dari backoffice.
      enum:
        - ACTIVE
        - SUSPENDED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
