# CheckoutOutletId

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
    CheckoutOutletId:
      type: string
      format: uuid
      description: >-
        Outlet transaksi (BC-48). OWNER: kosong = outlet utama. CASHIER: selalu
        outlet dari token, nilai ini diabaikan. Outlet INACTIVE → 409
        OUTLET_INACTIVE; outlet bukan milik merchant → 404 OUTLET_NOT_FOUND.
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
