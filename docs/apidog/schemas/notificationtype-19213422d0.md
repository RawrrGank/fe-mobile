# NotificationType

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
    NotificationType:
      type: string
      description: Jenis notifikasi (NOTIF-01/03, PRD-06).
      enum:
        - APPLICATION_SUBMITTED
        - APPLICATION_IN_REVIEW
        - APPLICATION_NEED_REVISION
        - APPLICATION_APPROVED
        - APPLICATION_REJECTED
        - PAYMENT_RECEIVED
        - LOW_STOCK
        - SETTLEMENT_SUCCESS
        - OUTLET_CHANGED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
