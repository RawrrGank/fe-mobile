# CsvImportResult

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
    CsvImportResult:
      type: object
      required:
        - imported
        - failed
      properties:
        imported:
          type: integer
        failed:
          type: integer
        errors:
          type: array
          items:
            $ref: '#/components/schemas/CsvImportError'
          description: Baris gagal dilaporkan tanpa membatalkan yang valid (PRD-09).
      x-apidog-orders:
        - imported
        - failed
        - errors
      x-apidog-folder: ''
    CsvImportError:
      type: object
      properties:
        row:
          type: integer
        message:
          type: string
      x-apidog-orders:
        - row
        - message
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
