# ApplicationStatusEvent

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
    ApplicationStatusEvent:
      type: object
      required:
        - status
        - at
      properties:
        status:
          $ref: '#/components/schemas/ApplicationStatus'
        at:
          type: string
          format: date-time
        note:
          type: string
          description: Catatan verifikator / ETA fase (ONB-05).
          nullable: true
        actor:
          type: string
          description: Pelaku (verifier/sistem).
          nullable: true
      x-apidog-orders:
        - status
        - at
        - note
        - actor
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
