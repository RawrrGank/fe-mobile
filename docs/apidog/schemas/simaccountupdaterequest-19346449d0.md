# SimAccountUpdateRequest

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
    SimAccountUpdateRequest:
      type: object
      description: >-
        v2.2 (BREAKING untuk fe-backoffice): hanya status REKENING (SIM-03).
        Data diri (nama, NIK, alamat, HP) dan status login pindah ke `PATCH
        /backoffice/nasabah/{userId}` (`NasabahUpdateRequest`).
      required:
        - status
      additionalProperties: false
      properties:
        status:
          $ref: '#/components/schemas/SimAccountStatus'
      x-apidog-orders:
        - status
      x-apidog-folder: ''
    SimAccountStatus:
      type: string
      description: >-
        Status rekening simulasi wondr (SIM-03). INACTIVE tidak bisa dipakai
        onboarding dan tidak menerima settlement; login nasabah tidak
        terpengaruh (SIM-03 v2.2).
      enum:
        - ACTIVE
        - INACTIVE
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
