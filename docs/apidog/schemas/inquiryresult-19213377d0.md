# InquiryResult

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
    InquiryResult:
      type: object
      required:
        - paymentId
        - status
        - updated
      properties:
        paymentId:
          type: string
          format: uuid
        status:
          $ref: '#/components/schemas/PaymentStatus'
        updated:
          type: boolean
          description: true bila status berubah akibat inquiry (POS-14).
      x-apidog-orders:
        - paymentId
        - status
        - updated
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
