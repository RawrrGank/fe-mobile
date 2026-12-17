# NotificationItem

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
    NotificationItem:
      type: object
      required:
        - id
        - type
        - title
        - read
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        type:
          $ref: '#/components/schemas/NotificationType'
        title:
          type: string
        body:
          type: string
        read:
          type: boolean
        link:
          type: string
          description: Deep-link ke halaman terkait (NOTIF-02).
          nullable: true
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - type
        - title
        - body
        - read
        - link
        - createdAt
      x-apidog-folder: ''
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
