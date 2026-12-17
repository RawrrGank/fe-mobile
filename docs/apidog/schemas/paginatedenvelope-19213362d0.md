# PaginatedEnvelope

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
    PaginatedEnvelope:
      type: object
      description: >-
        Envelope daftar berpaginasi. `data` = array item (kosong → `[]` dengan
        status 200, bukan 404/null). Endpoint menspesialisasi `data` dengan
        `allOf: [PaginatedEnvelope, { properties: { data: { type: array, items:
        <Schema> } } }]`.
      required:
        - data
        - meta
      properties:
        data:
          type: array
          items:
            type: string
        meta:
          $ref: '#/components/schemas/PaginationMeta'
      x-apidog-orders:
        - data
        - meta
      x-apidog-folder: ''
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
