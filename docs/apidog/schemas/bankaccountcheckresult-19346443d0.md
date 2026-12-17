# BankAccountCheckResult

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
    BankAccountCheckResult:
      type: object
      description: >-
        Hasil cek rekening + nomor HP sebelum registrasi (ONB-13). Sengaja
        minimal agar tidak bisa dipakai menebak data: nama pemegang hanya
        dikirim (termasking) bila status VALID dan nomor HP cocok.
      required:
        - status
        - phoneMatches
        - holderNameMasked
      properties:
        status:
          $ref: '#/components/schemas/BankAccountCheckStatus'
        phoneMatches:
          type: boolean
          description: >-
            Hanya untuk VALID. true/false = cocok/tidak dengan HP terdaftar;
            null = rekening belum punya data HP (lewati pengecekan HP). Selain
            VALID selalu null.
          nullable: true
        holderNameMasked:
          type: string
          description: Hanya bila VALID dan phoneMatches bukan false.
          examples:
            - RI*** LE*****
          nullable: true
      x-apidog-orders:
        - status
        - phoneMatches
        - holderNameMasked
      x-apidog-folder: ''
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
