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
      minProperties: 1
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 100
          description: Hanya bila rekening belum dipakai merchant (SIM-03).
        phone:
          type: string
          pattern: ^08[0-9]{8,13}$
          description: Ubah nomor HP terdaftar (ONB-13).
        status:
          $ref: '#/components/schemas/SimAccountStatus'
      x-apidog-orders:
        - name
        - phone
        - status
      x-apidog-folder: ''
    SimAccountStatus:
      type: string
      description: >-
        Status rekening simulasi wondr (SIM-03). INACTIVE tidak bisa dipakai
        onboarding, tidak menerima settlement, nasabah tidak bisa login.
      enum:
        - ACTIVE
        - INACTIVE
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
