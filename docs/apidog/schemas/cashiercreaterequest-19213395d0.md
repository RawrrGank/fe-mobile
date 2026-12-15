# CashierCreateRequest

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
    CashierCreateRequest:
      type: object
      required:
        - name
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 50
      x-apidog-orders:
        - name
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
security: []

```
