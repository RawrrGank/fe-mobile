# CashierLoginRequest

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
    CashierLoginRequest:
      type: object
      description: >-
        Login kasir = kode outlet + username + password (AUTH-08, v2.2). Kode
        outlet harus sama dengan outlet penempatan kasir; bila salah dibalas
        `401 INVALID_CREDENTIALS` umum dan dihitung gagal login (AUTH-06). Masa
        transisi: server dengan `CASHIER_LOGIN_REQUIRE_OUTLET=false` masih
        menerima request tanpa `outletCode`; klien WAJIB selalu mengirimnya.
      required:
        - outletCode
        - username
        - password
      additionalProperties: false
      properties:
        outletCode:
          type: string
          pattern: ^[a-z0-9]{4}-[0-9]{2}$
          description: >-
            Kode outlet `<kode merchant>-NN` (BC-49). Klien boleh mengingat
            nilai terakhir di perangkat.
          examples:
            - k7q2-01
        username:
          type: string
          description: Username kasir (format kodemerchant.nama) (AUTH-08).
          examples:
            - a1b2.budi
        password:
          type: string
      x-apidog-orders:
        - outletCode
        - username
        - password
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
