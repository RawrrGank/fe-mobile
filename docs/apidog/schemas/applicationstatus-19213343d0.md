# ApplicationStatus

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
