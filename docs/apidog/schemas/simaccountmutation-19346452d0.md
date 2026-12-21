# SimAccountMutation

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
    SimAccountMutation:
      type: object
      required:
        - id
        - type
        - amount
        - balanceAfter
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        type:
          $ref: '#/components/schemas/SimMutationType'
        amount:
          type: integer
          description: Nominal kredit (selalu positif).
        balanceAfter:
          type: integer
        description:
          type: string
          nullable: true
        settlementId:
          type: string
          format: uuid
          nullable: true
        merchantName:
          type: string
          description: Merchant asal dana (mutasi SETTLEMENT).
          nullable: true
        outletName:
          type: string
          description: Outlet asal dana (mutasi SETTLEMENT, SIM-04 v2.2).
          nullable: true
        periodStart:
          type: string
          format: date-time
          description: Periode settlement asal (mutasi SETTLEMENT).
          nullable: true
        periodEnd:
          type: string
          format: date-time
          nullable: true
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - type
        - amount
        - balanceAfter
        - description
        - settlementId
        - merchantName
        - outletName
        - periodStart
        - periodEnd
        - createdAt
      x-apidog-folder: ''
    SimMutationType:
      type: string
      description: >-
        Jenis mutasi rekening simulasi (BC-45). Keduanya kredit (menambah
        saldo).
      enum:
        - OPENING_BALANCE
        - SETTLEMENT
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
