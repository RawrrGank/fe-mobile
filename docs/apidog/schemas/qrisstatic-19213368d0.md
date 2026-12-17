# QrisStatic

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
    QrisStatic:
      type: object
      required:
        - qrString
        - nmid
      properties:
        qrString:
          type: string
          description: >-
            EMVCo/QRIS TLV (tag 26–51 merchant, 52 MCC, 53=360, 58–60, 63 CRC16)
            (QR-01).
        merchantName:
          type: string
        displayNameQris:
          type: string
          description: Nama tampilan QRIS outlet (tag 59, ≤25).
        nmid:
          type: string
          description: NMID outlet (BC-48).
        mid:
          type: string
        city:
          type: string
          description: Label kota QRIS outlet (tag 60).
        outlet:
          $ref: '#/components/schemas/OutletRef'
      x-apidog-orders:
        - qrString
        - merchantName
        - displayNameQris
        - nmid
        - mid
        - city
        - outlet
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
