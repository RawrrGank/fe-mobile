# OutletStatusRequest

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
    OutletStatusRequest:
      type: object
      description: Ubah status outlet dari backoffice (SUPER_ADMIN, tanpa OTP).
      required:
        - status
        - reason
      additionalProperties: false
      properties:
        status:
          $ref: '#/components/schemas/OutletStatus'
        reason:
          type: string
          minLength: 1
          maxLength: 500
          description: Alasan (dicatat di riwayat outlet; BC-33).
      x-apidog-orders:
        - status
        - reason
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
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
