# EligibleSettlementAccount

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
    EligibleSettlementAccount:
      type: object
      description: >-
        Rekening yang boleh dipilih untuk outlet (OUT-05): rekening simulasi
        ACTIVE milik nasabah aktif dengan NIK sama dengan NIK OWNER, dan tidak
        dipakai merchant lain. Saldo disembunyikan.
      required:
        - id
        - accountNumberMasked
        - holderName
        - usedByOutlets
      properties:
        id:
          type: string
          format: uuid
        accountNumberMasked:
          type: string
          examples:
            - 9876**8812
        holderName:
          type: string
        usedByOutlets:
          type: array
          description: >-
            Outlet merchant ini yang sudah memakai rekening tersebut (boleh
            dipakai bersama, BC-45).
          items:
            $ref: '#/components/schemas/OutletRef'
      x-apidog-orders:
        - id
        - accountNumberMasked
        - holderName
        - usedByOutlets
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
