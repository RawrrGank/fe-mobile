# OutletChangePending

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
    OutletChangePending:
      type: object
      description: Perubahan tertunda; data outlet BELUM berubah sampai OTP dikonfirmasi.
      required:
        - changeId
        - type
        - outletId
        - expiresAt
        - emailMasked
        - summary
      properties:
        changeId:
          type: string
          format: uuid
        type:
          $ref: '#/components/schemas/OutletChangeType'
        outletId:
          type: string
          format: uuid
          description: null untuk CREATE.
          nullable: true
        expiresAt:
          type: string
          format: date-time
          description: OTP & perubahan tertunda hangus (5 menit sejak dikirim).
        emailMasked:
          type: string
          examples:
            - bu***@contoh.id
        summary:
          type: string
          description: Ringkasan yang juga tertulis di email OTP (NOTIF-07).
          examples:
            - Ganti rekening outlet Kopi Senja Tebet ke ••8812
      x-apidog-orders:
        - changeId
        - type
        - outletId
        - expiresAt
        - emailMasked
        - summary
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
