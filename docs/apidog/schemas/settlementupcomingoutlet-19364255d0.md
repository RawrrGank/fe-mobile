# SettlementUpcomingOutlet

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
            - $ref: '#/components/schemas/SettlementAccountRef'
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
