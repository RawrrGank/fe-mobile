# AuthSession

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
    OutletRef:
      type: object
      description: >-
        Ringkasan outlet yang ditempelkan di item lain (pembayaran, order,
        settlement, kasir).
      required:
        - id
        - code
        - name
      properties:
        id:
          type: string
          format: uuid
        code:
          type: string
          description: >-
            Kode outlet `<kode merchant>-NN`, immutable & tak dipakai ulang
            (BC-49).
          examples:
            - k7q2-01
        name:
          type: string
          examples:
            - Kopi Senja Tebet
      x-apidog-orders:
        - id
        - code
        - name
      x-apidog-folder: ''
    AuthSession:
      type: object
      required:
        - user
        - tokens
      properties:
        user:
          $ref: '#/components/schemas/UserProfile'
        tokens:
          $ref: '#/components/schemas/TokenPair'
      x-apidog-orders:
        - user
        - tokens
      x-apidog-folder: ''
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
    UserProfile:
      type: object
      required:
        - id
        - role
        - name
        - isVerified
        - isActive
      properties:
        id:
          type: string
          format: uuid
        role:
          $ref: '#/components/schemas/Role'
        merchantId:
          type: string
          format: uuid
          description: null untuk peran backoffice.
          nullable: true
        name:
          type: string
        email:
          type: string
          format: email
          nullable: true
        phone:
          type: string
          nullable: true
        username:
          type: string
          description: Diisi untuk CASHIER dan NASABAH.
          nullable: true
        isVerified:
          type: boolean
        isActive:
          type: boolean
        mustChangePassword:
          type: boolean
          description: true saat kasir pertama login atau password direset (CSH-02).
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
        outletId:
          type: string
          format: uuid
          description: Outlet penempatan CASHIER (CSH-04); null untuk peran lain.
          nullable: true
        outlet:
          description: >-
            Ringkasan outlet penempatan CASHIER (dipakai header mode Kasir);
            null untuk peran lain.
          oneOf:
            - $ref: '#/components/schemas/OutletRef'
            - type: 'null'
      x-apidog-orders:
        - id
        - role
        - merchantId
        - name
        - email
        - phone
        - username
        - isVerified
        - isActive
        - mustChangePassword
        - lastLoginAt
        - outletId
        - outlet
      x-apidog-folder: ''
    Role:
      type: string
      description: >-
        Peran pengguna. MERCHANT=[OWNER,CASHIER];
        BACKOFFICE=[VERIFIER,SUPER_ADMIN]; NASABAH = pemilik rekening simulasi
        wondr (SIM-01/04), hanya untuk endpoint `/wondr/*`.
      enum:
        - OWNER
        - CASHIER
        - VERIFIER
        - SUPER_ADMIN
        - NASABAH
      x-apidog-folder: ''
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
