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
    SettlementUpcomingOutlet:
      type: object
      required:
        - outlet
        - pendingCount
        - pendingGross
        - pendingMdr
        - pendingNet
      properties:
        outlet:
          $ref: '#/components/schemas/OutletRef'
        pendingCount:
          type: integer
        pendingGross:
          type: integer
        pendingMdr:
          type: integer
        pendingNet:
          type: integer
        account:
          description: >-
            Rekening yang akan dikredit pada settlement berikutnya (BC-52); null
            bila tidak ada.
          oneOf:
            - type: 'null'
            - &ref_0
              $ref: '#/components/schemas/SettlementAccountRef'
      x-apidog-orders:
        - outlet
        - pendingCount
        - pendingGross
        - pendingMdr
        - pendingNet
        - account
      x-apidog-folder: ''
    SettlementAccountRef:
      type: object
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
      x-apidog-folder: ''
    OutletRef:
      type: object
      description: >-
        Ringkasan outlet yang ditempelkan di item lain (pembayaran, order,
        settlement, kasir).
      required:
        - id
        - code
        - name
      properties:
        id:
          type: string
          format: uuid
        code:
          type: string
          description: >-
            Kode outlet `<kode merchant>-NN`, immutable & tak dipakai ulang
            (BC-49).
          examples:
            - k7q2-01
        name:
          type: string
          examples:
            - Kopi Senja Tebet
      x-apidog-orders:
        - id
        - code
        - name
      x-apidog-folder: ''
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
            Rekening pencairan outlet yang difilter (termasking, BC-46). Tanpa
            `outletId`: rekening outlet utama (DEPRECATED, pakai
            `byOutlet[].account`). null bila belum ditautkan.
          oneOf:
            - type: 'null'
            - *ref_0
        byOutlet:
          type: array
          description: >-
            Rincian per outlet (STL-04 v2.2). Tanpa `outletId` berisi semua
            outlet; dengan `outletId` satu baris.
          items:
            $ref: '#/components/schemas/SettlementUpcomingOutlet'
      x-apidog-orders:
        - pendingCount
        - pendingGross
        - pendingMdr
        - pendingNet
        - scheduleWib
        - nextSettlementAt
        - lastSettlementRunAt
        - account
        - byOutlet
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
