# NasabahListItem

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
    NasabahListItem:
      type: object
      required:
        - userId
        - name
        - username
        - isActive
        - accountCount
        - createdAt
      properties:
        userId:
          type: string
          format: uuid
        name:
          type: string
        username:
          type: string
        nik:
          type: string
          description: Selalu termasking (BC-32).
          examples:
            - 3201********0001
          nullable: true
        phone:
          type: string
          nullable: true
        isActive:
          type: boolean
          description: Status login nasabah (SIM-03).
        accountCount:
          type: integer
          minimum: 0
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - userId
        - name
        - username
        - nik
        - phone
        - isActive
        - accountCount
        - createdAt
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
