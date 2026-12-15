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
        nmid:
          type: string
        mid:
          type: string
        city:
          type: string
      x-apidog-orders:
        - qrString
        - merchantName
        - nmid
        - mid
        - city
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
