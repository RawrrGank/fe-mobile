# CopyCatalogResult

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
    CopyCatalogResult:
      type: object
      required:
        - targetOutletId
        - productsCopied
        - categoriesCopied
      properties:
        targetOutletId:
          type: string
          format: uuid
        productsCopied:
          type: integer
          description: Jumlah produk aktif yang disalin dari sumber.
        categoriesCopied:
          type: integer
          description: >-
            Jumlah kategori baru yang dibuat di outlet tujuan (yang namanya
            sudah ada dipakai ulang).
      x-apidog-orders:
        - targetOutletId
        - productsCopied
        - categoriesCopied
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
