# RegisterRequest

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
    RegisterRequest:
      type: object
      required:
        - name
        - email
        - phone
        - password
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 100
          examples:
            - Budi Santoso
        email:
          type: string
          format: email
          examples:
            - budi@contoh.id
        phone:
          type: string
          pattern: ^08[0-9]{8,13}$
          description: Nomor HP Indonesia diawali 08 (AUTH-01).
          examples:
            - '081234567890'
        password:
          type: string
          minLength: 8
          description: Minimal 8 karakter, mengandung huruf dan angka (AUTH-01).
          examples:
            - rahasia123
      x-apidog-orders:
        - name
        - email
        - phone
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
