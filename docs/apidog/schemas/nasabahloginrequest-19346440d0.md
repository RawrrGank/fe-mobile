# NasabahLoginRequest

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
    NasabahLoginRequest:
      type: object
      required:
        - username
        - password
      additionalProperties: false
      properties:
        username:
          type: string
          maxLength: 50
          description: Username nasabah simulasi (SIM-04).
        password:
          type: string
          maxLength: 128
      x-apidog-orders:
        - username
        - password
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
