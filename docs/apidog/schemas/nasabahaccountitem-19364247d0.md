# NasabahAccountItem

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
    NasabahAccountItem:
      type: object
      description: Rekening milik nasabah di halaman detail nasabah (SIM-02 v2.2).
      required:
        - id
        - accountNumber
        - balance
        - status
        - usedBy
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        accountNumber:
          type: string
        balance:
          type: integer
        status:
          $ref: '#/components/schemas/SimAccountStatus'
        usedBy:
          type: array
          items:
            $ref: '#/components/schemas/SimAccountOutletUsage'
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - accountNumber
        - balance
        - status
        - usedBy
        - createdAt
      x-apidog-folder: ''
    SimAccountOutletUsage:
      type: object
      required:
        - merchantName
        - outletName
        - outletCode
      properties:
        merchantName:
          type: string
        outletName:
          type: string
        outletCode:
          type: string
          examples:
            - k7q2-01
      x-apidog-orders:
        - merchantName
        - outletName
        - outletCode
      x-apidog-folder: ''
    SimAccountStatus:
      type: string
      description: >-
        Status rekening simulasi wondr (SIM-03). INACTIVE tidak bisa dipakai
        onboarding dan tidak menerima settlement; login nasabah tidak
        terpengaruh (SIM-03 v2.2).
      enum:
        - ACTIVE
        - INACTIVE
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
