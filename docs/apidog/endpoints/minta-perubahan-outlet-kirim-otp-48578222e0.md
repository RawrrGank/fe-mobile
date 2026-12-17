# Minta perubahan outlet (kirim OTP)

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /outlets/changes:
    post:
      summary: Minta perubahan outlet (kirim OTP)
      deprecated: false
      description: >-
        Langkah 1 dari 2 (OUT-07, BC-53). Body `{ type, outletId?, data? }` —
        CREATE (data lengkap, OUT-03), UPDATE (field yang berubah, OUT-04),
        CHANGE_ACCOUNT (`{ settlementAccountId }`, OUT-05), DEACTIVATE/ACTIVATE
        (tanpa data, OUT-06). Validasi penuh dijalankan SEBELUM OTP dikirim;
        galat (OUTLET_NAME_ALREADY_USED, OUTLET_LIMIT_REACHED,
        BANK_ACCOUNT_NOT_OWNED, BANK_ACCOUNT_NOT_FOUND,
        BANK_ACCOUNT_ALREADY_LINKED, LAST_ACTIVE_OUTLET,
        OUTLET_HAS_PENDING_PAYMENTS) tampil di form. Sukses → perubahan tertunda
        disimpan 5 menit dan OTP 6 digit dikirim ke email OWNER beserta
        ringkasan (NOTIF-07). Data outlet BELUM berubah. Permintaan baru untuk
        outlet yang sama (atau CREATE baru) menggantikan permintaan lama. Hanya
        OWNER, merchant ACTIVE.
      operationId: requestOutletChange
      tags:
        - Outlets
        - Outlets
      parameters: []
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/OutletChangeRequest'
            examples:
              create:
                value:
                  type: CREATE
                  data:
                    name: Kopi Senja Kemang
                    displayNameQris: KOPI SENJA KEMANG
                    address: Jl. Kemang Raya 10
                    cityCode: '3174'
                    location:
                      lat: -6.26
                      lng: 106.81
                    settlementAccountId: 3f6c1e0a-8b2d-4c1e-9a77-2d4b5e6f7a81
                summary: Tambah outlet
              changeAccount:
                value:
                  type: CHANGE_ACCOUNT
                  outletId: 0b1c2d3e-4f50-6172-8394-a5b6c7d8e9f0
                  data:
                    settlementAccountId: 3f6c1e0a-8b2d-4c1e-9a77-2d4b5e6f7a81
                summary: Ganti rekening pencairan
              deactivate:
                value:
                  type: DEACTIVATE
                  outletId: 0b1c2d3e-4f50-6172-8394-a5b6c7d8e9f0
                summary: Nonaktifkan outlet
      responses:
        '202':
          description: Perubahan tertunda dibuat; OTP dikirim ke email OWNER.
          content:
            application/json:
              schema:
                allOf:
                  - $ref: '#/components/schemas/SuccessEnvelope'
                  - type: object
                    properties:
                      data:
                        $ref: '#/components/schemas/OutletChangePending'
                    x-apidog-orders:
                      - data
                    x-apidog-ignore-properties: []
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: Accepted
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
        '429':
          description: >-
            429 — Rate limit, batas kirim ulang OTP, atau akun terkunci
            sementara (AUTH-02/06).
          content:
            application/json:
              schema: *ref_0
              example:
                error:
                  code: RATE_LIMITED
                  message: Terlalu banyak permintaan. Coba lagi nanti.
                  requestId: 9b2f4c1e-7a3d-4e8b-b6c2-1d5e0f9a8c73
          headers:
            X-Request-Id:
              schema:
                type: string
            Retry-After:
              schema:
                type: string
          x-apidog-name: ''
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
              - id: 6IM6MWh_MxyQe8rSanP73
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: 6IM6MWh_MxyQe8rSanP73
            scopes:
              6IM6MWh_MxyQe8rSanP73:
                bearerAuth: []
      x-apidog-folder: Outlets
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48578222-run
components:
  schemas:
    OutletChangeRequest:
      description: >-
        Permintaan perubahan outlet (OUT-07). Validasi penuh (nama unik, batas
        10 outlet, rekening, outlet aktif terakhir, transaksi PENDING)
        dijalankan SEBELUM OTP dikirim, sehingga galat muncul di form.
        Permintaan baru untuk outlet yang sama (atau CREATE baru) menggantikan
        permintaan lama.
      oneOf:
        - $ref: '#/components/schemas/OutletChangeCreateRequest'
        - $ref: '#/components/schemas/OutletChangeUpdateRequest'
        - $ref: '#/components/schemas/OutletChangeAccountRequest'
        - $ref: '#/components/schemas/OutletChangeStatusRequest'
      discriminator:
        propertyName: type
        mapping:
          CREATE: '#/definitions/19364236'
          UPDATE: '#/definitions/19364238'
          CHANGE_ACCOUNT: '#/definitions/19364240'
          DEACTIVATE: '#/definitions/19364241'
          ACTIVATE: '#/definitions/19364241'
      x-apidog-folder: ''
    OutletChangeStatusRequest:
      type: object
      description: DEACTIVATE / ACTIVATE (OUT-06), tanpa `data`.
      required:
        - type
        - outletId
      additionalProperties: false
      properties:
        type:
          type: string
          enum:
            - DEACTIVATE
            - ACTIVATE
        outletId:
          type: string
          format: uuid
      x-apidog-orders:
        - type
        - outletId
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletChangeAccountRequest:
      type: object
      required:
        - type
        - outletId
        - data
      additionalProperties: false
      properties:
        type:
          type: string
          const: CHANGE_ACCOUNT
        outletId:
          type: string
          format: uuid
        data:
          $ref: '#/components/schemas/OutletChangeAccountData'
      x-apidog-orders:
        - type
        - outletId
        - data
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletChangeAccountData:
      type: object
      required:
        - settlementAccountId
      additionalProperties: false
      properties:
        settlementAccountId:
          type: string
          format: uuid
          description: Rekening baru (OUT-05); berlaku sejak dikonfirmasi (BC-52).
      x-apidog-orders:
        - settlementAccountId
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletChangeUpdateRequest:
      type: object
      required:
        - type
        - outletId
        - data
      additionalProperties: false
      properties:
        type:
          type: string
          const: UPDATE
        outletId:
          type: string
          format: uuid
        data:
          $ref: '#/components/schemas/OutletUpdateData'
      x-apidog-orders:
        - type
        - outletId
        - data
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletUpdateData:
      type: object
      description: >-
        Field yang diubah saja (OUT-04). Kode outlet, NMID, dan rekening tidak
        lewat sini.
      minProperties: 1
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 3
          maxLength: 40
        displayNameQris:
          type: string
          maxLength: 25
          pattern: ^[A-Za-z0-9 .,-]+$
          description: Mengubah ini membangun ulang QRIS statis (NMID sama).
        address:
          type: string
          minLength: 1
          maxLength: 500
        cityCode:
          type: string
          description: Mengubah ini membangun ulang QRIS statis (NMID sama).
        location: &ref_1
          $ref: '#/components/schemas/GeoPoint'
      x-apidog-orders:
        - name
        - displayNameQris
        - address
        - cityCode
        - location
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    GeoPoint:
      type: object
      required:
        - lat
        - lng
      properties:
        lat:
          type: number
          examples:
            - -6.2
        lng:
          type: number
          examples:
            - 106.816
      x-apidog-orders:
        - lat
        - lng
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletChangeCreateRequest:
      type: object
      required:
        - type
        - data
      additionalProperties: false
      properties:
        type:
          type: string
          const: CREATE
        data:
          $ref: '#/components/schemas/OutletCreateData'
      x-apidog-orders:
        - type
        - data
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletCreateData:
      type: object
      description: Data outlet baru (OUT-03).
      required:
        - name
        - displayNameQris
        - address
        - cityCode
        - location
        - settlementAccountId
      additionalProperties: false
      properties:
        name:
          type: string
          minLength: 3
          maxLength: 40
          description: Unik per merchant (409 OUTLET_NAME_ALREADY_USED).
          examples:
            - Kopi Senja Kemang
        displayNameQris:
          type: string
          maxLength: 25
          pattern: ^[A-Za-z0-9 .,-]+$
          description: >-
            Nama tampilan QRIS (aturan ONB-02: ≤25; huruf, angka, spasi, titik,
            koma, tanda hubung).
          examples:
            - KOPI SENJA KEMANG
        address:
          type: string
          minLength: 1
          maxLength: 500
        cityCode:
          type: string
          description: Kode kota/kabupaten dari `/reference/cities`.
          examples:
            - '3174'
        location: *ref_1
        settlementAccountId:
          type: string
          format: uuid
          description: ID dari `GET /outlets/eligible-accounts` (OUT-05).
      x-apidog-orders:
        - name
        - displayNameQris
        - address
        - cityCode
        - location
        - settlementAccountId
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletChangePending:
      type: object
      description: Perubahan tertunda; data outlet BELUM berubah sampai OTP dikonfirmasi.
      required:
        - changeId
        - type
        - outletId
        - expiresAt
        - emailMasked
        - summary
      properties:
        changeId:
          type: string
          format: uuid
        type:
          $ref: '#/components/schemas/OutletChangeType'
        outletId:
          type: string
          format: uuid
          description: null untuk CREATE.
          nullable: true
        expiresAt:
          type: string
          format: date-time
          description: OTP & perubahan tertunda hangus (5 menit sejak dikirim).
        emailMasked:
          type: string
          examples:
            - bu***@contoh.id
        summary:
          type: string
          description: Ringkasan yang juga tertulis di email OTP (NOTIF-07).
          examples:
            - Ganti rekening outlet Kopi Senja Tebet ke ••8812
      x-apidog-orders:
        - changeId
        - type
        - outletId
        - expiresAt
        - emailMasked
        - summary
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletChangeType:
      type: string
      description: >-
        Jenis perubahan outlet yang wajib dikonfirmasi OTP email (OUT-03..07,
        BC-53).
      enum:
        - CREATE
        - UPDATE
        - CHANGE_ACCOUNT
        - DEACTIVATE
        - ACTIVATE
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
