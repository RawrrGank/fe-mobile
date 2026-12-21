# SettlementRunResult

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
    SettlementRunResult:
      type: object
      required:
        - merchantsChecked
        - succeeded
        - failed
        - skipped
      properties:
        merchantsChecked:
          type: integer
        outletsChecked:
          type: integer
          description: Jumlah outlet yang diperiksa (v2.2).
        succeeded:
          type: integer
          description: Settlement SUCCESS yang dibuat.
        failed:
          type: integer
          description: Settlement FAILED yang dicatat.
        skipped:
          type: integer
          description: Merchant tanpa pembayaran baru / sedang diproses instance lain.
        settlementIds:
          type: array
          items:
            type: string
            format: uuid
      x-apidog-orders:
        - merchantsChecked
        - outletsChecked
        - succeeded
        - failed
        - skipped
        - settlementIds
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
