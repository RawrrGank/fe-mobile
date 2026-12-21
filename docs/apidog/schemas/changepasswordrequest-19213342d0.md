# ChangePasswordRequest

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
    ChangePasswordRequest:
      type: object
      required:
        - oldPassword
        - newPassword
      additionalProperties: false
      properties:
        oldPassword:
          type: string
        newPassword:
          type: string
          minLength: 8
      x-apidog-orders:
        - oldPassword
        - newPassword
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
