# SnapTokenResponse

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
    SnapTokenResponse:
      type: object
      required:
        - responseCode
        - responseMessage
      properties:
        responseCode:
          type: string
          examples:
            - '2007300'
        responseMessage:
          type: string
          examples:
            - Successful
        accessToken:
          type: string
        tokenType:
          type: string
          examples:
            - Bearer
        expiresIn:
          type: string
          examples:
            - '900'
      x-apidog-orders:
        - responseCode
        - responseMessage
        - accessToken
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
