# SimAccountCreateRequest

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
    SimAccountCreateRequest:
      type: object
      required:
        - name
        - username
        - password
        - nik
        - address
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 100
          description: Nama nasabah sekaligus nama pemegang rekening (BC-03).
        username:
          type: string
          pattern: ^[a-z0-9._]{4,50}$
          description: >-
            Unik global (dibandingkan dengan username kasir juga). Huruf kecil,
            angka, titik, garis bawah.
        password:
          type: string
          minLength: 8
          maxLength: 128
          description: Password awal; huruf + angka. Wajib diganti saat login pertama.
        accountNumber:
          type: string
          pattern: ^[0-9]{10}$
          description: Opsional; 10 digit. Kosong = dibuat otomatis.
        phone:
          type: string
          pattern: ^08[0-9]{8,13}$
          description: >-
            Nomor HP yang terdaftar di rekening (format 08…), dicocokkan saat
            cek rekening sebelum registrasi (ONB-13). Disarankan diisi.
        nik:
          type: string
          pattern: ^[0-9]{16}$
          description: >-
            NIK KTP nasabah; unik antar-nasabah (409 NIK_ALREADY_USED). Saat
            OWNER menyimpan rekening ini di onboarding, nama, NIK, dan alamat
            pemilik diisi otomatis dari rekening (ONB-12).
        address:
          type: string
          minLength: 1
          maxLength: 500
          description: Alamat sesuai KTP nasabah.
        initialBalance:
          type: integer
          minimum: 0
          maximum: 1000000000000
          default: 0
          description: Saldo awal (dicatat sebagai mutasi OPENING_BALANCE).
      x-apidog-orders:
        - name
        - username
        - password
        - accountNumber
        - phone
        - nik
        - address
        - initialBalance
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
