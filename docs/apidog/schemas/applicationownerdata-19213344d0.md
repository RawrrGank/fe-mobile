# ApplicationOwnerData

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
    ApplicationOwnerData:
      type: object
      description: >-
        Data pemilik (NIK dimasking pada respons; BC-32). Diisi otomatis dari
        rekening simulasi wondr saat `bankAccount.accountNumber` disimpan
        (ONB-12), sehingga klien tidak wajib mengirimnya.
      properties:
        name:
          type: string
          examples:
            - Budi Santoso
        nik:
          type: string
          description: 16 digit (ONB-02). Request=penuh; respons=termasking.
          examples:
            - 3201********0001
        address:
          type: string
      x-apidog-orders:
        - name
        - nik
        - address
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
