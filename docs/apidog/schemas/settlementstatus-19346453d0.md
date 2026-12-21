# SettlementStatus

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
    SettlementStatus:
      type: string
      description: >-
        Status settlement simulasi (STL-02/03). SUCCESS = dana bersih
        dikreditkan ke rekening simulasi; FAILED = rekening tidak ada/nonaktif,
        pembayaran tetap belum disettle dan ikut siklus berikutnya.
      enum:
        - SUCCESS
        - FAILED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
