# OutletChangeUpdateRequest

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
        location:
          $ref: '#/components/schemas/GeoPoint'
      x-apidog-orders:
        - name
        - displayNameQris
        - address
        - cityCode
        - location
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
