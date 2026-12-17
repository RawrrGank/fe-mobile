# BankAccountCheckStatus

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
    BankAccountCheckStatus:
      type: string
      description: >-
        Hasil cek rekening sebelum registrasi (ONB-13). VALID = rekening
        simulasi wondr terdaftar, aktif, dan belum dipakai merchant; NOT_FOUND =
        tidak terdaftar atau nonaktif; ALREADY_LINKED = sudah dipakai merchant
        lain.
      enum:
        - VALID
        - NOT_FOUND
        - ALREADY_LINKED
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
