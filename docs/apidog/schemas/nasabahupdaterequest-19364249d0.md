# NasabahUpdateRequest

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
    NasabahUpdateRequest:
      type: object
      description: Kelola data & login nasabah (SIM-03 v2.2).
      minProperties: 1
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 100
          description: >-
            Hanya bila belum ada rekeningnya yang dipakai merchant (409
            CONFLICT).
        phone:
          type: string
          pattern: ^08[0-9]{8,13}$
          description: Nomor HP terdaftar (ONB-13).
        address:
          type: string
          minLength: 1
          maxLength: 500
        nik:
          type: string
          pattern: ^[0-9]{16}$
          description: >-
            Hanya untuk melengkapi data lama / bila belum ada rekening yang
            dipakai merchant; unik (409 NIK_ALREADY_USED).
        isActive:
          type: boolean
          description: >-
            false = login nasabah ditolak & sesi dicabut; rekening tidak ikut
            nonaktif.
      x-apidog-orders:
        - name
        - phone
        - address
        - nik
        - isActive
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
