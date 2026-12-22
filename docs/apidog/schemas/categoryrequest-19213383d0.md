# CategoryRequest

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
    CategoryRequest:
      type: object
      required:
        - name
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 50
          description: Unik per outlet (PRD-01, PRD-11).
        outletId:
          type: string
          format: uuid
          description: >-
            Outlet pemilik kategori (OWNER); kosong = outlet utama. Katalog per
            outlet (PRD-11). Hanya saat create.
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
