# OutletListItem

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
    OutletListItem:
      type: object
      description: Baris daftar outlet (OUT-02).
      required:
        - id
        - code
        - name
        - displayNameQris
        - address
        - cityCode
        - nmid
        - status
        - isPrimary
        - cashierCount
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        code:
          type: string
          examples:
            - k7q2-01
        name:
          type: string
          examples:
            - Kopi Senja Tebet
        displayNameQris:
          type: string
          maxLength: 25
          examples:
            - KOPI SENJA TEBET
        address:
          type: string
        cityCode:
          type: string
          description: Kode kota/kabupaten (master data `/reference/cities`).
        cityName:
          type: string
        nmid:
          type: string
          description: NMID simulasi outlet, unik global (BC-48).
        status:
          $ref: '#/components/schemas/OutletStatus'
        isPrimary:
          type: boolean
        settlementAccount:
          description: >-
            Rekening pencairan outlet; null hanya untuk data lama yang belum
            punya rekening.
          oneOf:
            - $ref: '#/components/schemas/OutletSettlementAccount'
            - type: 'null'
        cashierCount:
          type: integer
          minimum: 0
          description: Jumlah kasir yang ditempatkan (aktif & nonaktif).
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - code
        - name
        - displayNameQris
        - address
        - cityCode
        - cityName
        - nmid
        - status
        - isPrimary
        - settlementAccount
        - cashierCount
        - createdAt
      x-apidog-folder: ''
    OutletSettlementAccount:
      type: object
      description: >-
        Rekening pencairan outlet (termasking, saldo tidak pernah dikirim;
        BC-32/46).
      required:
        - id
        - accountNumberMasked
        - holderName
        - status
      properties:
        id:
          type: string
          format: uuid
          description: ID rekening simulasi (dipakai sebagai `settlementAccountId`).
        accountNumberMasked:
          type: string
          examples:
            - 1234**7890
        holderName:
          type: string
        status:
          $ref: '#/components/schemas/SimAccountStatus'
      x-apidog-orders:
        - id
        - accountNumberMasked
        - holderName
        - status
      x-apidog-folder: ''
    OutletStatus:
      type: string
      description: >-
        Status outlet (BC-50), terpisah dari status merchant. INACTIVE = tidak
        bisa membuat QRIS dinamis, checkout POS, atau menerima login kasir;
        pembayaran ke QRIS statis-nya tetap dicatat & disettle.
      enum:
        - ACTIVE
        - INACTIVE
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
