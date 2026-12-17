# Ubah data / status login nasabah

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /backoffice/nasabah/{userId}:
    patch:
      summary: Ubah data / status login nasabah
      deprecated: false
      description: >-
        Ubah nama (hanya bila belum ada rekeningnya yang dipakai merchant),
        nomor HP, alamat, NIK (data lama), dan/atau status login (SIM-03 v2.2).
        isActive=false menolak login & mencabut sesi nasabah, tanpa
        menonaktifkan rekening. Hanya SUPER_ADMIN.
      operationId: updateNasabah
      tags:
        - Backoffice
        - Backoffice
      parameters:
        - name: userId
          in: path
          description: ID akun NASABAH (UUID).
          required: true
          example: ''
          schema:
            type: string
            format: uuid
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/NasabahUpdateRequest'
      responses:
        '200':
          description: Nasabah diperbarui.
          content:
            application/json:
              schema:
                allOf:
                  - $ref: '#/components/schemas/SuccessEnvelope'
                  - type: object
                    properties:
                      data:
                        $ref: '#/components/schemas/Nasabah'
                    x-apidog-orders:
                      - data
                    x-apidog-ignore-properties: []
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: OK
        '400':
          description: 400 — Body tidak bisa dibaca (mis. JSON rusak).
          content:
            application/json:
              schema: &ref_0
                $ref: '#/components/schemas/ErrorEnvelope'
              example:
                error:
                  code: MALFORMED_REQUEST
                  message: Body request tidak dapat dibaca.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Bad Request
        '401':
          description: >-
            401 — Belum login, token salah/kedaluwarsa, atau kredensial salah
            (pesan login gagal selalu sama).
          content:
            application/json:
              schema: *ref_0
              example:
                error:
                  code: UNAUTHENTICATED
                  message: Autentikasi diperlukan.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
            WWW-Authenticate:
              schema:
                type: string
          x-apidog-name: Unauthorized
        '403':
          description: >-
            403 — Sudah login tapi tidak berhak (peran, akun belum
            terverifikasi/nonaktif, merchant SUSPENDED).
          content:
            application/json:
              schema: *ref_0
              example:
                error:
                  code: FORBIDDEN
                  message: Anda tidak berhak mengakses sumber daya ini.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Forbidden
        '404':
          description: >-
            404 — Data atau route tidak ditemukan (termasuk data milik merchant
            lain, BC-31).
          content:
            application/json:
              schema: *ref_0
              example:
                error:
                  code: NOT_FOUND
                  message: Data tidak ditemukan.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Record Not Found
        '409':
          description: >-
            409 — Bentrok dengan kondisi data saat ini (mis. email dipakai,
            transisi status tak sah, stok tidak cukup).
          content:
            application/json:
              schema: *ref_0
              example:
                error:
                  code: INVALID_STATUS_TRANSITION
                  message: Transisi status tidak diizinkan.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: ''
        '422':
          description: >-
            422 — Isi body/query gagal validasi. SEMUA field yang gagal
            dikembalikan sekaligus di `details`.
          content:
            application/json:
              schema: *ref_0
              example:
                error:
                  code: VALIDATION_ERROR
                  message: Data yang dikirim tidak valid.
                  details:
                    - field: email
                      code: INVALID_FORMAT
                      message: Format email tidak valid.
                    - field: items.0.quantity
                      code: TOO_SMALL
                      message: Jumlah minimal 1.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Parameter Error
        '500':
          description: >-
            500 — Galat tak terduga. Pesan selalu generik; detail hanya di log
            server bersama requestId.
          content:
            application/json:
              schema: *ref_0
              example:
                error:
                  code: INTERNAL_ERROR
                  message: Terjadi kesalahan pada server. Silakan coba lagi.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Server Error
      security:
        - bearerAuth: []
          x-apidog:
            schemeGroups:
              - id: tWYQMCJZ0IIpWrq3S8I8k
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: tWYQMCJZ0IIpWrq3S8I8k
            scopes:
              tWYQMCJZ0IIpWrq3S8I8k:
                bearerAuth: []
      x-apidog-folder: Backoffice
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48578211-run
components:
  schemas:
    NasabahUpdateRequest:
      type: object
      description: Kelola data & login nasabah (SIM-03 v2.2).
      minProperties: 1
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 100
          description: >-
            Hanya bila belum ada rekeningnya yang dipakai merchant (409
            CONFLICT).
        phone:
          type: string
          pattern: ^08[0-9]{8,13}$
          description: Nomor HP terdaftar (ONB-13).
        address:
          type: string
          minLength: 1
          maxLength: 500
        nik:
          type: string
          pattern: ^[0-9]{16}$
          description: >-
            Hanya untuk melengkapi data lama / bila belum ada rekening yang
            dipakai merchant; unik (409 NIK_ALREADY_USED).
        isActive:
          type: boolean
          description: >-
            false = login nasabah ditolak & sesi dicabut; rekening tidak ikut
            nonaktif.
      x-apidog-orders:
        - name
        - phone
        - address
        - nik
        - isActive
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    Nasabah:
      type: object
      description: Detail nasabah untuk SUPER_ADMIN (SIM-02 v2.2).
      required:
        - userId
        - name
        - username
        - isActive
        - mustChangePassword
        - accounts
        - createdAt
      properties:
        userId:
          type: string
          format: uuid
        name:
          type: string
          description: Sekaligus nama pemegang semua rekeningnya.
        username:
          type: string
        nik:
          type: string
          description: Selalu termasking (BC-32).
          nullable: true
        address:
          type: string
          nullable: true
        phone:
          type: string
          nullable: true
        isActive:
          type: boolean
        mustChangePassword:
          type: boolean
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
        accounts:
          type: array
          items:
            $ref: '#/components/schemas/NasabahAccountItem'
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
      x-apidog-orders:
        - userId
        - name
        - username
        - nik
        - address
        - phone
        - isActive
        - mustChangePassword
        - lastLoginAt
        - accounts
        - createdAt
        - updatedAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    NasabahAccountItem:
      type: object
      description: Rekening milik nasabah di halaman detail nasabah (SIM-02 v2.2).
      required:
        - id
        - accountNumber
        - balance
        - status
        - usedBy
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        accountNumber:
          type: string
        balance:
          type: integer
        status:
          $ref: '#/components/schemas/SimAccountStatus'
        usedBy:
          type: array
          items:
            $ref: '#/components/schemas/SimAccountOutletUsage'
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - accountNumber
        - balance
        - status
        - usedBy
        - createdAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    SimAccountOutletUsage:
      type: object
      required:
        - merchantName
        - outletName
        - outletCode
      properties:
        merchantName:
          type: string
        outletName:
          type: string
        outletCode:
          type: string
          examples:
            - k7q2-01
      x-apidog-orders:
        - merchantName
        - outletName
        - outletCode
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    SimAccountStatus:
      type: string
      description: >-
        Status rekening simulasi wondr (SIM-03). INACTIVE tidak bisa dipakai
        onboarding dan tidak menerima settlement; login nasabah tidak
        terpengaruh (SIM-03 v2.2).
      enum:
        - ACTIVE
        - INACTIVE
      x-apidog-folder: ''
    SuccessEnvelope:
      type: object
      description: >-
        Envelope sukses untuk satu data. Endpoint domain menspesialisasi `data`
        dengan `allOf: [SuccessEnvelope, { properties: { data: <SchemaKhusus> }
        }]`.
      required:
        - data
      properties:
        data:
          type: string
      x-apidog-orders:
        - data
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ErrorEnvelope:
      type: object
      description: >-
        Bentuk respons galat seragam untuk SEMUA endpoint di bawah `/api/v1`
        (termasuk 404 route & galat framework).
      required:
        - error
      additionalProperties: false
      properties:
        error:
          $ref: '#/components/schemas/ErrorBody'
      x-apidog-orders:
        - error
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ErrorBody:
      type: object
      required:
        - code
        - message
        - requestId
      additionalProperties: false
      properties:
        code:
          $ref: '#/components/schemas/ErrorCode'
        message:
          type: string
          description: >-
            Pesan aman untuk manusia; boleh berubah/diterjemahkan. Galat 5xx
            selalu generik.
          examples:
            - Data yang dikirim tidak valid.
        details:
          type: array
          minItems: 1
          description: >-
            Rincian per-field (terutama VALIDATION_ERROR). SEMUA field yang
            gagal dikirim sekaligus. Dihilangkan bila kosong.
          items:
            $ref: '#/components/schemas/FieldError'
        requestId:
          type: string
          description: >-
            Sama dengan header `X-Request-Id`; dipakai untuk menelusuri log
            server.
          examples:
            - 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
      x-apidog-orders:
        - code
        - message
        - details
        - requestId
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    FieldError:
      type: object
      description: >-
        Rincian galat satu field. Nilai input sensitif (password, token, OTP)
        TIDAK pernah dikirim balik.
      required:
        - field
        - code
        - message
      additionalProperties: false
      properties:
        field:
          type: string
          description: >-
            Path field dengan notasi titik untuk data bersarang/array (mis.
            `items.0.quantity`).
          examples:
            - items.0.quantity
        code:
          $ref: '#/components/schemas/FieldErrorCode'
        message:
          type: string
          examples:
            - Jumlah minimal 1.
      x-apidog-orders:
        - field
        - code
        - message
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    FieldErrorCode:
      type: string
      description: >-
        Kode rincian galat per-field (`error.details[].code`). Stabil; jangan
        dipakai ulang untuk arti lain.
      enum:
        - REQUIRED
        - INVALID_TYPE
        - INVALID_FORMAT
        - INVALID_VALUE
        - TOO_SMALL
        - TOO_LARGE
        - TOO_SHORT
        - TOO_LONG
        - NOT_ALLOWED
      x-apidog-folder: ''
    ErrorCode:
      type: string
      description: >
        Kode galat stabil (dibaca program). Pemetaan ke HTTP:

        - 400: MALFORMED_REQUEST (body tak bisa dibaca, mis. JSON rusak)

        - 401: UNAUTHENTICATED, TOKEN_EXPIRED, INVALID_CREDENTIALS,
        REFRESH_TOKEN_INVALID, INVALID_SIGNATURE

        - 403: FORBIDDEN, ACCOUNT_NOT_VERIFIED, ACCOUNT_INACTIVE,
        MERCHANT_SUSPENDED, APPLICATION_LOCKED_BY_OTHER,
               OUTLET_INACTIVE (login kasir ke outlet nonaktif, AUTH-08)
        - 404: NOT_FOUND, APPLICATION_NOT_FOUND (termasuk data milik merchant
        lain & route tak dikenal),
               OUTLET_NOT_FOUND (outlet tidak ada / milik merchant lain),
               OUTLET_CHANGE_NOT_FOUND (perubahan tertunda kedaluwarsa, dibatalkan, atau diganti permintaan baru; OUT-07)
        - 405: METHOD_NOT_ALLOWED

        - 409: CONFLICT, INVALID_STATUS_TRANSITION, EMAIL_ALREADY_USED,
        PHONE_ALREADY_USED, SKU_ALREADY_USED,
               CATEGORY_NAME_ALREADY_USED, CATEGORY_NOT_EMPTY, ACTIVE_APPLICATION_EXISTS, APPLICATION_INCOMPLETE,
               DOCUMENT_NOT_REVISABLE, DOCUMENTS_NOT_REVIEWED, INSUFFICIENT_STOCK, PRODUCT_INACTIVE, PRODUCT_IMAGE_LIMIT,
               USERNAME_ALREADY_USED, ACCOUNT_NUMBER_ALREADY_USED, NIK_ALREADY_USED, BANK_ACCOUNT_ALREADY_LINKED,
               OUTLET_NAME_ALREADY_USED, OUTLET_LIMIT_REACHED (maks 10, BC-47), LAST_ACTIVE_OUTLET (BC-47),
               OUTLET_HAS_PENDING_PAYMENTS (QR dinamis/order QRIS PENDING, OUT-06),
               OUTLET_INACTIVE (QR dinamis/checkout/penempatan kasir di outlet nonaktif, BC-50),
               OUTLET_CHANGE_CONFLICT (data outlet berubah sejak permintaan OTP dibuat, OUT-07)
        - 413: FILE_TOO_LARGE

        - 415: UNSUPPORTED_MEDIA_TYPE (Content-Type request),
        UNSUPPORTED_FILE_TYPE (jenis berkas unggahan)

        - 422: VALIDATION_ERROR (+ details per-field), OTP_INVALID, OTP_EXPIRED,
        CASH_INSUFFICIENT,
               BANK_ACCOUNT_NOT_FOUND (rekening simulasi tidak terdaftar/nonaktif, ONB-12),
               BANK_ACCOUNT_HOLDER_MISMATCH (nama/NIK pemilik ≠ data pemegang rekening simulasi, BC-03),
               BANK_ACCOUNT_NOT_OWNED (rekening outlet bukan milik nasabah ber-NIK sama dengan OWNER, OUT-05)
        - 429: RATE_LIMITED, OTP_RESEND_LIMIT, ACCOUNT_LOCKED (selalu dengan
        header Retry-After)

        - 500: INTERNAL_ERROR (pesan generik; detail hanya di log bersama
        requestId)

        - 502: UPSTREAM_ERROR (penyedia QRIS/SNAP membalas galat)

        - 503: SERVICE_UNAVAILABLE (maintenance/dependensi tidak sehat; header
        Retry-After)

        - 504: UPSTREAM_TIMEOUT (penyedia QRIS/SNAP timeout)
      enum:
        - MALFORMED_REQUEST
        - UNAUTHENTICATED
        - TOKEN_EXPIRED
        - INVALID_CREDENTIALS
        - REFRESH_TOKEN_INVALID
        - INVALID_SIGNATURE
        - FORBIDDEN
        - ACCOUNT_NOT_VERIFIED
        - ACCOUNT_INACTIVE
        - MERCHANT_SUSPENDED
        - APPLICATION_LOCKED_BY_OTHER
        - NOT_FOUND
        - APPLICATION_NOT_FOUND
        - METHOD_NOT_ALLOWED
        - CONFLICT
        - INVALID_STATUS_TRANSITION
        - EMAIL_ALREADY_USED
        - PHONE_ALREADY_USED
        - SKU_ALREADY_USED
        - CATEGORY_NAME_ALREADY_USED
        - CATEGORY_NOT_EMPTY
        - ACTIVE_APPLICATION_EXISTS
        - APPLICATION_INCOMPLETE
        - DOCUMENT_NOT_REVISABLE
        - DOCUMENTS_NOT_REVIEWED
        - INSUFFICIENT_STOCK
        - PRODUCT_INACTIVE
        - PRODUCT_IMAGE_LIMIT
        - USERNAME_ALREADY_USED
        - ACCOUNT_NUMBER_ALREADY_USED
        - NIK_ALREADY_USED
        - BANK_ACCOUNT_ALREADY_LINKED
        - FILE_TOO_LARGE
        - UNSUPPORTED_MEDIA_TYPE
        - UNSUPPORTED_FILE_TYPE
        - VALIDATION_ERROR
        - OTP_INVALID
        - OTP_EXPIRED
        - CASH_INSUFFICIENT
        - BANK_ACCOUNT_NOT_FOUND
        - BANK_ACCOUNT_HOLDER_MISMATCH
        - RATE_LIMITED
        - OTP_RESEND_LIMIT
        - ACCOUNT_LOCKED
        - INTERNAL_ERROR
        - UPSTREAM_ERROR
        - SERVICE_UNAVAILABLE
        - UPSTREAM_TIMEOUT
        - OUTLET_NOT_FOUND
        - OUTLET_CHANGE_NOT_FOUND
        - OUTLET_NAME_ALREADY_USED
        - OUTLET_LIMIT_REACHED
        - LAST_ACTIVE_OUTLET
        - OUTLET_HAS_PENDING_PAYMENTS
        - OUTLET_INACTIVE
        - OUTLET_CHANGE_CONFLICT
        - BANK_ACCOUNT_NOT_OWNED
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
