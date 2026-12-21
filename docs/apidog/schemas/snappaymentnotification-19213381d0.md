# SnapPaymentNotification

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
    SnapPaymentNotification:
      type: object
      required:
        - originalReferenceNo
        - latestTransactionStatus
        - amount
      properties:
        originalReferenceNo:
          type: string
        originalPartnerReferenceNo:
          type: string
          description: Kosong untuk QRIS statis (QR-05).
        latestTransactionStatus:
          type: string
          description: 00=SUCCESS, 06=no change, lain=log (BC-40).
        transactionStatusDesc:
          type: string
        amount:
          $ref: '#/components/schemas/SnapAmount'
        additionalInfo:
          type: object
          properties:
            issuerName:
              type: string
            issuerRrn:
              type: string
            nmid:
              type: string
              description: Wajib untuk QRIS statis (routing merchant).
          x-apidog-orders:
            - issuerName
            - issuerRrn
            - nmid
      x-apidog-orders:
        - originalReferenceNo
        - originalPartnerReferenceNo
        - latestTransactionStatus
        - transactionStatusDesc
        - amount
        - additionalInfo
      x-apidog-folder: ''
    SnapAmount:
      type: object
      properties:
        value:
          type: string
          description: Desimal 2 angka; disimpan rupiah bulat (BC-15).
          examples:
            - '10000.00'
        currency:
          type: string
          const: IDR
      x-apidog-orders:
        - value
        - currency
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
