# CsvImportError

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
