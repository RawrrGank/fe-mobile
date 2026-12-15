# SettlementUpcoming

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
    SettlementUpcoming:
      type: object
      description: >-
        Ringkasan dana yang belum dicairkan & jadwal siklus berikutnya
        (STL-01/04).
      required:
        - pendingCount
        - pendingGross
        - pendingMdr
        - pendingNet
        - scheduleWib
        - nextSettlementAt
      properties:
        pendingCount:
          type: integer
          description: Pembayaran QRIS SUCCESS yang belum disettle (BC-43).
        pendingGross:
          type: integer
        pendingMdr:
          type: integer
        pendingNet:
          type: integer
          description: Estimasi dana bersih pada settlement berikutnya.
        scheduleWib:
          type: array
          description: Jam settlement harian (WIB, STL-01).
          items:
            type: string
            pattern: ^([01][0-9]|2[0-3]):[0-5][0-9]$
          examples:
            - - '08:00'
              - '11:00'
              - '14:00'
              - '17:00'
              - '20:00'
        nextSettlementAt:
          type: string
          format: date-time
          description: >-
            Jam jadwal berikutnya (+07:00). Bila jadwal terakhir sudah lewat
            tapi belum diproses, berisi jadwal itu (diproses ≤ 1 menit).
        lastSettlementRunAt:
          type: string
          format: date-time
          nullable: true
        account:
          description: >-
            Rekening pencairan simulasi wondr (termasking, BC-46); null bila
            belum ditautkan.
          oneOf:
            - type: 'null'
            - type: object
              required:
                - accountNumberMasked
                - holderName
                - status
              properties:
                accountNumberMasked:
                  type: string
                  examples:
                    - 1234**7890
                holderName:
                  type: string
                status:
                  $ref: '#/components/schemas/SimAccountStatus'
              x-apidog-orders:
                - accountNumberMasked
                - holderName
                - status
      x-apidog-orders:
        - pendingCount
        - pendingGross
        - pendingMdr
        - pendingNet
        - scheduleWib
        - nextSettlementAt
        - lastSettlementRunAt
        - account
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
