# Terbitkan token B2B (SNAP)

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /snap/v1.0/access-token/b2b:
    post:
      summary: Terbitkan token B2B (SNAP)
      deprecated: false
      description: >-
        Penyedia minta access token B2B; verifikasi SHA256withRSA atas
        clientId|X-TIMESTAMP (QR-05 langkah 1). Token berlaku 15 menit.
      operationId: snapAccessToken
      tags:
        - Webhook
        - Webhook
      parameters: []
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required:
                - grantType
              properties:
                grantType:
                  type: string
                  const: client_credentials
              x-apidog-orders:
                - grantType
              x-apidog-ignore-properties: []
      responses:
        '200':
          description: Token terbit (atau kode galat SNAP).
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/SnapTokenResponse'
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: OK
        '400':
          description: Format/field wajib salah (4007301/4007302).
          content:
            application/json:
              schema: &ref_0
                $ref: '#/components/schemas/SnapNotificationResponse'
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Bad Request
        '401':
          description: Tanda tangan/klien tidak valid (SNAP).
          content:
            application/json:
              schema: *ref_0
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Unauthorized
      security:
        - Combination: []
          x-apidog:
            schemeGroups:
              - id: eeKMcXuKdShJ1bwyF39GG
                schemeIds:
                  - Combination
            required: true
            use:
              id: eeKMcXuKdShJ1bwyF39GG
            scopes:
              eeKMcXuKdShJ1bwyF39GG:
                snapClientKey: []
                snapTimestamp: []
                snapSignature: []
      x-apidog-folder: Webhook
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48166722-run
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
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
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
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
  securitySchemes:
    bearerAuth:
      type: jwt
      scheme: bearer
      bearerFormat: JWT
      description: >-
        JWT access token (TTL 15 menit). Kirim sebagai header `Authorization:
        Bearer <token>`.
    snapAccessToken:
      type: bearer
      scheme: bearer
      description: Token B2B dari /access-token/b2b (Bearer).
    snapClientKey:
      type: apikey
      in: header
      name: X-CLIENT-KEY
      description: Client key penyedia (untuk /access-token/b2b).
    snapTimestamp:
      type: apikey
      in: header
      name: X-TIMESTAMP
      description: Stempel waktu ISO 8601 (toleransi QRIS_WEBHOOK_TOLERANCE_SEC).
    snapSignature:
      type: apikey
      in: header
      name: X-SIGNATURE
      description: 'Tanda tangan: SHA256withRSA (token) / HMAC-SHA512 (notifikasi) (QR-05).'
    snapExternalId:
      type: apikey
      in: header
      name: X-EXTERNAL-ID
      description: ID idempotensi; ID sama = respons sama tanpa proses ulang (QR-05).
    snapPartnerId:
      type: apikey
      in: header
      name: X-PARTNER-ID
      description: Identitas partner penyedia.
    Combination:
      group:
        - id: 655463
        - id: 655464
        - id: 655465
      type: combination
    Combination1:
      group:
        - id: 655462
        - id: 655464
        - id: 655465
        - id: 655466
        - id: 655467
      type: combination
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
