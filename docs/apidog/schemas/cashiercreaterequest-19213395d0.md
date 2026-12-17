# CashierCreateRequest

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
    CashierCreateRequest:
      type: object
      required:
        - name
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 50
        outletId:
          type: string
          format: uuid
          description: >-
            Outlet penempatan, harus outlet ACTIVE milik merchant (AUTH-05,
            CSH-04). Masa transisi: kosong = outlet utama; setelah transisi
            menjadi wajib — klien WAJIB selalu mengirimnya.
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
