# ApplicationListItem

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
    ApplicationListItem:
      type: object
      required:
        - id
        - status
      properties:
        id:
          type: string
          format: uuid
        applicationNumber:
          type: string
          nullable: true
        status:
          $ref: '#/components/schemas/ApplicationStatus'
        ownerName:
          type: string
        businessName:
          type: string
        submittedAt:
          type: string
          format: date-time
          nullable: true
        lockedBy:
          type: string
          description: Verifier yang mengunci (IN_REVIEW).
          nullable: true
        revisionDeadline:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - id
        - applicationNumber
        - status
        - ownerName
        - businessName
        - submittedAt
        - lockedBy
        - revisionDeadline
      x-apidog-folder: ''
    ApplicationStatus:
      type: string
      description: >-
        Status pengajuan onboarding (BC-06). Transisi
        DRAFT→SUBMITTED→IN_REVIEW→{APPROVED,NEED_REVISION,REJECTED};
        NEED_REVISION→SUBMITTED.
      enum:
        - DRAFT
        - SUBMITTED
        - IN_REVIEW
        - NEED_REVISION
        - APPROVED
        - REJECTED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
