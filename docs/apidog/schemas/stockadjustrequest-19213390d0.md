# StockAdjustRequest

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
    StockAdjustRequest:
      type: object
      required:
        - type
        - quantity
      additionalProperties: false
      properties:
        type:
          type: string
          enum:
            - IN
            - ADJUSTMENT
          description: IN=tambah stok; ADJUSTMENT=koreksi manual (PRD-04).
        quantity:
          type: integer
          minimum: -9999999999
          maximum: 9999999999
          description: Bilangan bulat; hasil stok tak boleh negatif (PRD-04, BC-23).
        note:
          type: string
          maxLength: 500
          description: Wajib dan tidak boleh kosong untuk ADJUSTMENT (PRD-04).
        outletId:
          type: string
          format: uuid
          description: >-
            Outlet yang stoknya diubah (OWNER; kosong = outlet utama). CASHIER
            selalu outlet penempatannya (field diabaikan).
      allOf:
        - type: string
        - type: string
      x-apidog-orders:
        - type
        - quantity
        - note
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
