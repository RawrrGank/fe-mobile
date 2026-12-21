# OutletChangeRequest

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
    OutletChangeRequest:
      description: >-
        Permintaan perubahan outlet (OUT-07). Validasi penuh (nama unik, batas
        10 outlet, rekening, outlet aktif terakhir, transaksi PENDING)
        dijalankan SEBELUM OTP dikirim, sehingga galat muncul di form.
        Permintaan baru untuk outlet yang sama (atau CREATE baru) menggantikan
        permintaan lama.
      oneOf:
        - $ref: '#/components/schemas/OutletChangeCreateRequest'
        - $ref: '#/components/schemas/OutletChangeUpdateRequest'
        - $ref: '#/components/schemas/OutletChangeAccountRequest'
        - $ref: '#/components/schemas/OutletChangeStatusRequest'
      discriminator:
        propertyName: type
        mapping:
          CREATE: '#/definitions/19364236'
          UPDATE: '#/definitions/19364238'
          CHANGE_ACCOUNT: '#/definitions/19364240'
          DEACTIVATE: '#/definitions/19364241'
          ACTIVATE: '#/definitions/19364241'
      x-apidog-folder: ''
    OutletChangeStatusRequest:
      type: object
      description: DEACTIVATE / ACTIVATE (OUT-06), tanpa `data`.
      required:
        - type
        - outletId
      additionalProperties: false
      properties:
        type:
          type: string
          enum:
            - DEACTIVATE
            - ACTIVATE
        outletId:
          type: string
          format: uuid
      x-apidog-orders:
        - type
        - outletId
      x-apidog-folder: ''
    OutletChangeAccountRequest:
      type: object
      required:
        - type
        - outletId
        - data
      additionalProperties: false
      properties:
        type:
          type: string
          const: CHANGE_ACCOUNT
        outletId:
          type: string
          format: uuid
        data:
          $ref: '#/components/schemas/OutletChangeAccountData'
      x-apidog-orders:
        - type
        - outletId
        - data
      x-apidog-folder: ''
    OutletChangeAccountData:
      type: object
      required:
        - settlementAccountId
      additionalProperties: false
      properties:
        settlementAccountId:
          type: string
          format: uuid
          description: Rekening baru (OUT-05); berlaku sejak dikonfirmasi (BC-52).
      x-apidog-orders:
        - settlementAccountId
      x-apidog-folder: ''
    OutletChangeUpdateRequest:
      type: object
      required:
        - type
        - outletId
        - data
      additionalProperties: false
      properties:
        type:
          type: string
          const: UPDATE
        outletId:
          type: string
          format: uuid
        data:
          $ref: '#/components/schemas/OutletUpdateData'
      x-apidog-orders:
        - type
        - outletId
        - data
      x-apidog-folder: ''
    OutletUpdateData:
      type: object
      description: >-
        Field yang diubah saja (OUT-04). Kode outlet, NMID, dan rekening tidak
        lewat sini.
      minProperties: 1
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 3
          maxLength: 40
        displayNameQris:
          type: string
          maxLength: 25
          pattern: ^[A-Za-z0-9 .,-]+$
          description: Mengubah ini membangun ulang QRIS statis (NMID sama).
        address:
          type: string
          minLength: 1
          maxLength: 500
        cityCode:
          type: string
          description: Mengubah ini membangun ulang QRIS statis (NMID sama).
        location: &ref_0
          $ref: '#/components/schemas/GeoPoint'
      x-apidog-orders:
        - name
        - displayNameQris
        - address
        - cityCode
        - location
      x-apidog-folder: ''
    OutletChangeCreateRequest:
      type: object
      required:
        - type
        - data
      additionalProperties: false
      properties:
        type:
          type: string
          const: CREATE
        data:
          $ref: '#/components/schemas/OutletCreateData'
      x-apidog-orders:
        - type
        - data
      x-apidog-folder: ''
    OutletCreateData:
      type: object
      description: Data outlet baru (OUT-03).
      required:
        - name
        - displayNameQris
        - address
        - cityCode
        - location
        - settlementAccountId
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 3
          maxLength: 40
          description: Unik per merchant (409 OUTLET_NAME_ALREADY_USED).
          examples:
            - Kopi Senja Kemang
        displayNameQris:
          type: string
          maxLength: 25
          pattern: ^[A-Za-z0-9 .,-]+$
          description: >-
            Nama tampilan QRIS (aturan ONB-02: ≤25; huruf, angka, spasi, titik,
            koma, tanda hubung).
          examples:
            - KOPI SENJA KEMANG
        address:
          type: string
          minLength: 1
          maxLength: 500
        cityCode:
          type: string
          description: Kode kota/kabupaten dari `/reference/cities`.
          examples:
            - '3174'
        location: *ref_0
        settlementAccountId:
          type: string
          format: uuid
          description: ID dari `GET /outlets/eligible-accounts` (OUT-05).
      x-apidog-orders:
        - name
        - displayNameQris
        - address
        - cityCode
        - location
        - settlementAccountId
      x-apidog-folder: ''
    GeoPoint:
      type: object
      required:
        - lat
        - lng
      properties:
        lat:
          type: number
          examples:
            - -6.2
        lng:
          type: number
          examples:
            - 106.816
      x-apidog-orders:
        - lat
        - lng
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
