# OrderStatus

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
    OrderStatus:
      type: string
      description: >-
        Status order POS (BC-22). Tunai→PAID; QRIS
        PENDING→{PAID,EXPIRED,CANCELLED}; PAID→REFUNDED.
      enum:
        - PENDING
        - PAID
        - EXPIRED
        - CANCELLED
        - REFUNDED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
