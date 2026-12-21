# CashierCreateResult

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
    CashierCreateResult:
      type: object
      required:
        - cashier
        - initialPassword
      properties:
        cashier:
          $ref: '#/components/schemas/Cashier'
        initialPassword:
          type: string
          description: >-
            Password awal, wajib diganti saat kasir pertama login (AUTH-05).
            Ditampilkan sekali.
      x-apidog-orders:
        - cashier
        - initialPassword
      x-apidog-folder: ''
    Cashier:
      type: object
      required:
        - id
        - name
        - username
        - active
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        username:
          type: string
          description: kodemerchant.nama, unik global, immutable (AUTH-05, CSH-02).
        active:
          type: boolean
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
        createdAt:
          type: string
          format: date-time
        outlet:
          description: Outlet penempatan beserta statusnya (CSH-01/04).
          allOf:
            - $ref: '#/components/schemas/OutletRef'
            - type: object
              properties:
                status:
                  $ref: '#/components/schemas/OutletStatus'
              x-apidog-orders:
                - status
      x-apidog-orders:
        - id
        - name
        - username
        - active
        - lastLoginAt
        - createdAt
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
