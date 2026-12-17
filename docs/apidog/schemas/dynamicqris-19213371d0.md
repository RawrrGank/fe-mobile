# DynamicQris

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
    DynamicQris:
      type: object
      required:
        - paymentId
        - qrString
        - amount
        - validityPeriod
        - status
      properties:
        paymentId:
          type: string
          format: uuid
        qrString:
          type: string
          description: TLV dengan tag 54 nominal, tag 62 partnerReferenceNo (QR-03).
        amount:
          type: integer
        validityPeriod:
          type: string
          format: date-time
          description: Kedaluwarsa absolut ISO 8601, 15 menit (QR-03).
        status:
          $ref: '#/components/schemas/PaymentStatus'
        partnerReferenceNo:
          type: string
        outlet:
          $ref: '#/components/schemas/OutletRef'
      x-apidog-orders:
        - paymentId
        - qrString
        - amount
        - validityPeriod
        - status
        - partnerReferenceNo
        - outlet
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
