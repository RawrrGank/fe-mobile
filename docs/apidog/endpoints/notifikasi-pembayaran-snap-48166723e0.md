# Notifikasi pembayaran (SNAP)

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /snap/v1.0/qr-mpm-payment-notify:
    post:
      summary: Notifikasi pembayaran (SNAP)
      deprecated: false
      description: >-
        Callback pembayaran QRIS. Verifikasi Bearer token + HMAC-SHA512 atas
        HTTPMethod:path:token:hex(SHA256(minified body)):X-TIMESTAMP. Idempoten
        per X-EXTERNAL-ID. Dinamis: nominal wajib cocok (mismatch →
        NEEDS_REVIEW, QR-13). Statis: nominal apa pun diterima (QR-07).
      operationId: snapPaymentNotify
      tags:
        - Webhook
        - Webhook
      parameters: []
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SnapPaymentNotification'
      responses:
        '200':
          description: Diterima/diproses (atau dicatat late/duplikat) — kode SNAP di body.
          content:
            application/json:
              schema: &ref_0
                $ref: '#/components/schemas/SnapNotificationResponse'
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: OK
        '400':
          description: Format/field wajib salah (4005201/4005202).
          content:
            application/json:
              schema: *ref_0
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Bad Request
        '401':
          description: Token/tanda tangan tidak valid.
          content:
            application/json:
              schema: *ref_0
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Unauthorized
      security:
        - Combination1: []
          x-apidog:
            schemeGroups:
              - id: iqq-D0G9bp1MGPDJiqdAS
                schemeIds:
                  - Combination1
            required: true
            use:
              id: iqq-D0G9bp1MGPDJiqdAS
            scopes:
              iqq-D0G9bp1MGPDJiqdAS:
                snapAccessToken: []
                snapTimestamp: []
                snapSignature: []
                snapExternalId: []
                snapPartnerId: []
      x-apidog-folder: Webhook
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48166723-run
components:
  schemas:
    SnapPaymentNotification:
      type: object
      required:
        - originalReferenceNo
        - latestTransactionStatus
        - amount
      properties:
        originalReferenceNo:
          type: string
        originalPartnerReferenceNo:
          type: string
          description: Kosong untuk QRIS statis (QR-05).
        latestTransactionStatus:
          type: string
          description: 00=SUCCESS, 06=no change, lain=log (BC-40).
        transactionStatusDesc:
          type: string
        amount:
          $ref: '#/components/schemas/SnapAmount'
        additionalInfo:
          type: object
          properties:
            issuerName:
              type: string
            issuerRrn:
              type: string
            nmid:
              type: string
              description: Wajib untuk QRIS statis (routing merchant).
          x-apidog-orders:
            - issuerName
            - issuerRrn
            - nmid
          x-apidog-ignore-properties: []
      x-apidog-orders:
        - originalReferenceNo
        - originalPartnerReferenceNo
        - latestTransactionStatus
        - transactionStatusDesc
        - amount
        - additionalInfo
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    SnapAmount:
      type: object
      properties:
        value:
          type: string
          description: Desimal 2 angka; disimpan rupiah bulat (BC-15).
          examples:
            - '10000.00'
        currency:
          type: string
          const: IDR
      x-apidog-orders:
        - value
        - currency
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
