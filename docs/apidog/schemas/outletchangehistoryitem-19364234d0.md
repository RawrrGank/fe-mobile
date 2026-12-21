# OutletChangeHistoryItem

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
    OutletChangeHistoryItem:
      type: object
      description: >-
        Catatan perubahan outlet yang diterapkan, append-only (OUT-08, BC-33).
        Rekening selalu termasking.
      required:
        - id
        - changeType
        - actorName
        - otpVerifiedAt
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        changeType:
          $ref: '#/components/schemas/OutletChangeType'
        before:
          type: object
          additionalProperties: true
          description: >-
            Nilai field sebelum perubahan (hanya field yang berubah); null untuk
            CREATE.
          x-apidog-orders: []
          examples:
            - settlementAccount: 1234**7890
          nullable: true
        after:
          type: object
          additionalProperties: true
          description: Nilai field sesudah perubahan.
          x-apidog-orders: []
          examples:
            - settlementAccount: 9876**8812
          nullable: true
        actorName:
          type: string
          description: >-
            Pelaku (OWNER, atau SUPER_ADMIN untuk perubahan status dari
            backoffice).
          nullable: true
        otpVerifiedAt:
          type: string
          format: date-time
          description: >-
            Bukti perubahan sudah diverifikasi OTP (OUT-08); null = perubahan
            status oleh SUPER_ADMIN dari backoffice (alasan di `after.reason`).
          nullable: true
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - changeType
        - before
        - after
        - actorName
        - otpVerifiedAt
        - createdAt
      x-apidog-folder: ''
    OutletChangeType:
      type: string
      description: >-
        Jenis perubahan outlet yang wajib dikonfirmasi OTP email (OUT-03..07,
        BC-53).
      enum:
        - CREATE
        - UPDATE
        - CHANGE_ACCOUNT
        - DEACTIVATE
        - ACTIVATE
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
