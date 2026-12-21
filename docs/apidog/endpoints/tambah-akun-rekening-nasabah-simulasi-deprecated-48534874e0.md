# Tambah akun & rekening nasabah simulasi (deprecated)

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /backoffice/sim-accounts:
    post:
      summary: Tambah akun & rekening nasabah simulasi (deprecated)
      deprecated: true
      description: >-
        DEPRECATED (M9) — gunakan `POST /backoffice/nasabah` untuk membuat
        nasabah dan rekening pertama. Body permintaan tetap sama; respons
        mempertahankan bentuk rekening lama untuk kompatibilitas klien. Jika NIK
        sudah terdaftar → 409 NIK_ALREADY_USED; tambahkan rekening lewat `POST
        /backoffice/nasabah/{userId}/accounts` (SIM-06). Membuat akun NASABAH +
        rekening simulasi seolah-olah nasabah sudah punya rekening BNI (SIM-01).
        Nomor rekening dibuat otomatis bila kosong. Saldo awal > 0 dicatat
        sebagai mutasi OPENING_BALANCE. Hanya SUPER_ADMIN.
      operationId: createSimAccount
      tags:
        - Backoffice
        - Backoffice
      parameters: []
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SimAccountCreateRequest'
      responses:
        '201':
          description: Rekening dibuat.
          content:
            application/json:
              schema:
                allOf:
                  - $ref: '#/components/schemas/SuccessEnvelope'
                  - type: object
                    properties:
                      data:
                        $ref: '#/components/schemas/SimAccountAdmin'
                    x-apidog-orders:
                      - data
                    x-apidog-ignore-properties: []
          headers:
            X-Request-Id:
              schema:
                type: string
            Location:
              schema:
                type: string
          x-apidog-name: Created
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
              - id: ZLv-Y1wd6JVsub-Zqqpco
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: ZLv-Y1wd6JVsub-Zqqpco
            scopes:
              ZLv-Y1wd6JVsub-Zqqpco:
                bearerAuth: []
      x-apidog-folder: Backoffice
      x-apidog-status: deprecated
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48534874-run
components:
  schemas:
    SimAccountCreateRequest:
      type: object
      required:
        - name
        - username
        - password
        - nik
        - address
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 100
          description: Nama nasabah sekaligus nama pemegang rekening (BC-03).
        username:
          type: string
          pattern: ^[a-z0-9._]{4,50}$
          description: >-
            Unik global (dibandingkan dengan username kasir juga). Huruf kecil,
            angka, titik, garis bawah.
        password:
          type: string
          minLength: 8
          maxLength: 128
          description: Password awal; huruf + angka. Wajib diganti saat login pertama.
        accountNumber:
          type: string
          pattern: ^[0-9]{10}$
          description: Opsional; 10 digit. Kosong = dibuat otomatis.
        phone:
          type: string
          pattern: ^08[0-9]{8,13}$
          description: >-
            Nomor HP yang terdaftar di rekening (format 08…), dicocokkan saat
            cek rekening sebelum registrasi (ONB-13). Disarankan diisi.
        nik:
          type: string
          pattern: ^[0-9]{16}$
          description: >-
            NIK KTP nasabah; unik antar-nasabah (409 NIK_ALREADY_USED). Saat
            OWNER menyimpan rekening ini di onboarding, nama, NIK, dan alamat
            pemilik diisi otomatis dari rekening (ONB-12).
        address:
          type: string
          minLength: 1
          maxLength: 500
          description: Alamat sesuai KTP nasabah.
        initialBalance:
          type: integer
          minimum: 0
          maximum: 1000000000000
          default: 0
          description: Saldo awal (dicatat sebagai mutasi OPENING_BALANCE).
      x-apidog-orders:
        - name
        - username
        - password
        - accountNumber
        - phone
        - nik
        - address
        - initialBalance
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    SimAccountAdmin:
      type: object
      description: Detail rekening simulasi untuk SUPER_ADMIN (SIM-02).
      required:
        - id
        - userId
        - accountNumber
        - holderName
        - username
        - balance
        - status
        - mustChangePassword
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        userId:
          type: string
          format: uuid
          description: Akun NASABAH pemilik rekening.
        accountNumber:
          type: string
        holderName:
          type: string
        username:
          type: string
        phone:
          type: string
          description: Nomor HP terdaftar di rekening (ONB-13).
          nullable: true
        nik:
          type: string
          description: >-
            NIK KTP nasabah, selalu termasking (BC-32). null = rekening lama
            tanpa data KTP.
          examples:
            - 3201********0001
          nullable: true
        address:
          type: string
          description: Alamat sesuai KTP nasabah (SIM-01).
          nullable: true
        balance:
          type: integer
        status:
          $ref: '#/components/schemas/SimAccountStatus'
        mustChangePassword:
          type: boolean
        merchant:
          oneOf:
            - $ref: '#/components/schemas/SimAccountMerchantRef'
            - type: 'null'
        usedBy:
          type: array
          description: Outlet yang memakai rekening ini (SIM-02 v2.2).
          items:
            $ref: '#/components/schemas/SimAccountOutletUsage'
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - userId
        - accountNumber
        - holderName
        - username
        - phone
        - nik
        - address
        - balance
        - status
        - mustChangePassword
        - merchant
        - usedBy
        - lastLoginAt
        - createdAt
        - updatedAt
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
    SimAccountMerchantRef:
      type: object
      description: Merchant yang memakai rekening ini sebagai rekening pencairan (BC-45).
      required:
        - id
        - businessName
      properties:
        id:
          type: string
          format: uuid
        businessName:
          type: string
        merchantCode:
          type: string
          nullable: true
        status:
          $ref: '#/components/schemas/MerchantStatus'
      x-apidog-orders:
        - id
        - businessName
        - merchantCode
        - status
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    MerchantStatus:
      type: string
      description: >-
        Status operasional merchant setelah APPROVED (BC-04). SUSPENDED hanya
        dari backoffice.
      enum:
        - ACTIVE
        - SUSPENDED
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
