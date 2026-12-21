# SnapNotificationResponse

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
    SnapNotificationResponse:
      type: object
      required:
        - responseCode
        - responseMessage
      properties:
        responseCode:
          type: string
          description: 2005200 ok/late, 4005201/02 bad, 5005200 internal (QR-05).
          examples:
            - '2005200'
        responseMessage:
          type: string
      x-apidog-orders:
        - responseCode
        - responseMessage
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
