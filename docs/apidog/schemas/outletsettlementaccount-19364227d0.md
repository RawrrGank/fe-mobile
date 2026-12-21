# OutletSettlementAccount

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
    OutletSettlementAccount:
      type: object
      description: >-
        Rekening pencairan outlet (termasking, saldo tidak pernah dikirim;
        BC-32/46).
      required:
        - id
        - accountNumberMasked
        - holderName
        - status
      properties:
        id:
          type: string
          format: uuid
          description: ID rekening simulasi (dipakai sebagai `settlementAccountId`).
        accountNumberMasked:
          type: string
          examples:
            - 1234**7890
        holderName:
          type: string
        status:
          $ref: '#/components/schemas/SimAccountStatus'
      x-apidog-orders:
        - id
        - accountNumberMasked
        - holderName
        - status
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
