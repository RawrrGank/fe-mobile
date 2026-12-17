# OrderPayment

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
    OrderPayment:
      type: object
      properties:
        paymentId:
          type: string
          format: uuid
          nullable: true
        status:
          $ref: '#/components/schemas/PaymentStatus'
        qrString:
          type: string
          description: QRIS dinamis bila metode QRIS.
          nullable: true
        validityPeriod:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - paymentId
        - status
        - qrString
        - validityPeriod
      x-apidog-folder: ''
    PaymentStatus:
      type: string
      description: >-
        REKONSILIASI: boilerplate `{PENDING,SUCCESS,FAILED,EXPIRED}` → PRD
        (BC-40). `FAILED` dibuang (callback gagal QR-15 = log-only, bukan
        status). Hanya SUCCESS dihitung di dashboard/analitik/mutasi default.
      enum:
        - PENDING
        - SUCCESS
        - EXPIRED
        - CANCELLED
        - NEEDS_REVIEW
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
