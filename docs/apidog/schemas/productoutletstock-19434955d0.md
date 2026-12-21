# ProductOutletStock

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
    ProductOutletStock:
      type: object
      required:
        - outlet
        - stockCurrent
        - low
      properties:
        outlet:
          allOf:
            - $ref: '#/components/schemas/OutletRef'
            - type: object
              properties:
                status:
                  $ref: '#/components/schemas/OutletStatus'
              x-apidog-orders:
                - status
        stockCurrent:
          type: integer
          description: Outlet tanpa catatan stok = 0.
        low:
          type: boolean
          description: true bila stok ≤ `minStockThreshold` produk.
      x-apidog-orders:
        - outlet
        - stockCurrent
        - low
      x-apidog-folder: ''
    OutletStatus:
      type: string
      description: >-
        Status outlet (BC-50), terpisah dari status merchant. INACTIVE = tidak
        bisa membuat QRIS dinamis, checkout POS, atau menerima login kasir;
        pembayaran ke QRIS statis-nya tetap dicatat & disettle.
      enum:
        - ACTIVE
        - INACTIVE
      x-apidog-folder: ''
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
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
