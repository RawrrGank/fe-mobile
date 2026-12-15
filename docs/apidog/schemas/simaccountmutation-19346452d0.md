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
security: []

```
