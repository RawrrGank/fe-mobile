# ProductRequest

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
    ProductRequest:
      type: object
      required:
        - categoryId
        - name
        - sellPrice
        - unit
      additionalProperties: false
      properties:
        categoryId:
          type: string
          format: uuid
        name:
          type: string
          minLength: 1
          maxLength: 150
          pattern: \S
        sku:
          type: string
          maxLength: 50
        sellPrice:
          type: integer
          minimum: 1
          maximum: 999999999999
        costPrice:
          type: integer
          minimum: 0
          maximum: 999999999999
        unit:
          type: string
          minLength: 1
          maxLength: 20
          pattern: \S
        description:
          type: string
          maxLength: 1000
        unlimitedStock:
          type: boolean
          default: false
        initialStock:
          type: integer
          minimum: 0
          maximum: 9999999999
          description: Stok awal saat create (PRD-04).
        minStockThreshold:
          type: integer
          minimum: 0
          maximum: 9999999999
        outletId:
          type: string
          format: uuid
          description: >-
            Outlet pemilik produk & tujuan `initialStock` (OWNER); kosong =
            outlet utama. Katalog per outlet (PRD-11). Outlet milik merchant
            lain → 404.
      x-apidog-orders:
        - categoryId
        - name
        - sku
        - sellPrice
        - costPrice
        - unit
        - description
        - unlimitedStock
        - initialStock
        - minStockThreshold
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
