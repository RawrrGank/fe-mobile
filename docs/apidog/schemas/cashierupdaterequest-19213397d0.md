# CashierUpdateRequest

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
    CashierUpdateRequest:
      type: object
      minProperties: 1
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 50
          description: Rename; username tidak berubah (CSH-02).
        outletId:
          type: string
          format: uuid
          description: >-
            Pindah outlet (CSH-04), tanpa OTP. Harus outlet ACTIVE milik
            merchant (409 OUTLET_INACTIVE). Bila berbeda dari outlet sekarang,
            semua sesi kasir dicabut dan kasir harus login ulang dengan kode
            outlet baru.
      x-apidog-orders:
        - name
        - outletId
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
