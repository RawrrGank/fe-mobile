# PaginationMeta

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
    PaginationMeta:
      type: object
      description: >-
        Metadata paginasi offset (query `page` & `size`; `perPage` = `size`
        efektif, maks 100).
      required:
        - page
        - perPage
        - total
        - totalPages
      additionalProperties: false
      properties:
        page:
          type: integer
          minimum: 1
          examples:
            - 1
        perPage:
          type: integer
          minimum: 1
          maximum: 100
          examples:
            - 20
        total:
          type: integer
          minimum: 0
          examples:
            - 57
        totalPages:
          type: integer
          minimum: 0
          examples:
            - 3
      x-apidog-orders:
        - page
        - perPage
        - total
        - totalPages
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
