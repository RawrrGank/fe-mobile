# SimMutationType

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
    SimMutationType:
      type: string
      description: >-
        Jenis mutasi rekening simulasi (BC-45). Keduanya kredit (menambah
        saldo).
      enum:
        - OPENING_BALANCE
        - SETTLEMENT
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
