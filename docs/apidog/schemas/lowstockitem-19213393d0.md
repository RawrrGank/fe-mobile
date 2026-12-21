# LowStockItem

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
    OutletRef:
      type: object
      description: >-
        Ringkasan outlet yang ditempelkan di item lain (pembayaran, order,
        settlement, kasir).
      required:
        - id
        - code
        - name
      properties:
        id:
          type: string
          format: uuid
        code:
          type: string
          description: >-
            Kode outlet `<kode merchant>-NN`, immutable & tak dipakai ulang
            (BC-49).
          examples:
            - k7q2-01
        name:
          type: string
          examples:
            - Kopi Senja Tebet
      x-apidog-orders:
        - id
        - code
        - name
      x-apidog-folder: ''
    LowStockItem:
      type: object
      description: Satu baris per produk per outlet yang stoknya ≤ ambang minimum produk.
      required:
        - productId
        - name
        - stockCurrent
        - outlet
      properties:
        productId:
          type: string
          format: uuid
        name:
          type: string
        stockCurrent:
          type: integer
          description: Stok di `outlet`.
        minStockThreshold:
          type: integer
        outlet:
          $ref: '#/components/schemas/OutletRef'
      x-apidog-orders:
        - productId
        - name
        - stockCurrent
        - minStockThreshold
        - outlet
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
