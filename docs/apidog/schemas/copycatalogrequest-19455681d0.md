# CopyCatalogRequest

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
    CopyCatalogRequest:
      type: object
      required:
        - sourceOutletId
      additionalProperties: false
      properties:
        sourceOutletId:
          type: string
          format: uuid
          description: >-
            Outlet sumber katalog (milik merchant yang sama). Milik merchant
            lain → 404.
        targetOutletId:
          type: string
          format: uuid
          description: >-
            Outlet tujuan (OWNER); kosong = outlet utama. Harus beda dari sumber
            (→ 422).
      x-apidog-orders:
        - sourceOutletId
        - targetOutletId
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
