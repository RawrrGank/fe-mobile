# TokenPair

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
    TokenPair:
      type: object
      required:
        - accessToken
        - refreshToken
        - tokenType
        - expiresIn
      properties:
        accessToken:
          type: string
        refreshToken:
          type: string
          description: Token opaque, disimpan server-side (revocable).
        tokenType:
          type: string
          const: Bearer
        expiresIn:
          type: integer
          description: >-
            Detik masa berlaku access token (900). OWNER refresh 7h, CASHIER 12h
            (AUTH-03).
          examples:
            - 900
      x-apidog-orders:
        - accessToken
        - refreshToken
        - tokenType
        - expiresIn
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
