# OutletChangeCreateRequest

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
        location:
          $ref: '#/components/schemas/GeoPoint'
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
