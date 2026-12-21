# ApplicationBusinessData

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
    ApplicationBusinessData:
      type: object
      properties:
        businessName:
          type: string
        displayNameQris:
          type: string
          maxLength: 25
          description: >-
            Nama tampil QRIS (≤25; huruf, angka, spasi, titik, koma, dash)
            (ONB-02, QR-01).
        businessType:
          type: string
          description: Kode jenis_usaha (lookup → MCC; Reference).
        city:
          type: string
          description: Kode kota/kabupaten (lookup → label QRIS ≤15).
        address:
          type: string
        location:
          $ref: '#/components/schemas/GeoPoint'
        monthlyTurnover:
          type: string
          enum:
            - UP_TO_5JT
            - 5JT_TO_50JT
            - 50JT_TO_167JT
            - 167JT_TO_1250JT
            - 1250JT_TO_4170JT
          description: >-
            Bracket omzet/bulan → skala usaha untuk tarif MDR (QR-08). ASUMSI
            batas PP 7/2021 dibagi 12: UP_TO_5JT, 5JT_TO_50JT, 50JT_TO_167JT =
            MIKRO; 167JT_TO_1250JT = KECIL; 1250JT_TO_4170JT = MENENGAH.
        npwp:
          type: string
          description: Opsional, 15–16 digit bila diisi (ONB-02).
          nullable: true
        nib:
          type: string
          description: Opsional, 13 digit bila diisi (ONB-02).
          nullable: true
      x-apidog-orders:
        - businessName
        - displayNameQris
        - businessType
        - city
        - address
        - location
        - monthlyTurnover
        - npwp
        - nib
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
