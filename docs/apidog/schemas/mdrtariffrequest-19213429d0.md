# MdrTariffRequest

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
    MdrTariffRequest:
      type: object
      required:
        - scale
        - thresholdAmount
        - belowRate
        - aboveRate
        - effectiveFrom
      additionalProperties: false
      properties:
        scale:
          type: string
          enum:
            - MIKRO
            - KECIL
            - MENENGAH
        thresholdAmount:
          type: integer
        belowRate:
          type: number
        aboveRate:
          type: number
        effectiveFrom:
          type: string
          format: date
      x-apidog-orders:
        - scale
        - thresholdAmount
        - belowRate
        - aboveRate
        - effectiveFrom
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
