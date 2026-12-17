# PaymentMethod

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
    PaymentMethod:
      type: string
      description: Metode bayar. CASH hanya pada order POS; QRIS pada semua sumber.
      enum:
        - CASH
        - QRIS
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
