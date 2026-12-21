# Konfirmasi perubahan outlet dengan OTP

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /outlets/changes/{changeId}/confirm:
    post:
      summary: Konfirmasi perubahan outlet dengan OTP
      deprecated: false
      description: >-
        Langkah 2 dari 2 (OUT-07). OTP benar → perubahan diterapkan dalam satu
        transaksi, dicatat di riwayat (OUT-08), lalu email pemberitahuan +
        notifikasi OUTLET_CHANGED dikirim (NOTIF-07). CREATE → 201 + Location
        (kode outlet berikutnya, NMID & QRIS statis baru); jenis lain → 200.
        Galat: 422 OTP_INVALID (5 kali salah → perubahan hangus) / OTP_EXPIRED;
        404 OUTLET_CHANGE_NOT_FOUND (kedaluwarsa, dibatalkan, atau diganti
        permintaan lain → minta ulang); 409 OUTLET_CHANGE_CONFLICT (data outlet
        berubah sejak permintaan → muat ulang form) atau galat validasi yang
        muncul belakangan (mis. OUTLET_HAS_PENDING_PAYMENTS). OTP sekali pakai.
        Hanya OWNER.
      operationId: confirmOutletChange
      tags:
        - Outlets
        - Outlets
      parameters:
        - name: changeId
          in: path
          description: ID perubahan tertunda.
          required: true
          example: ''
          schema:
            type: string
            format: uuid
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/OutletChangeConfirmRequest'
      responses:
        '200':
          description: >-
            Perubahan diterapkan (UPDATE, CHANGE_ACCOUNT, DEACTIVATE, ACTIVATE);
            outlet terbaru.
          content:
            application/json:
              schema:
                allOf:
                  - &ref_0
                    $ref: '#/components/schemas/SuccessEnvelope'
                  - type: object
                    properties:
                      data: &ref_1
                        $ref: '#/components/schemas/Outlet'
                    x-apidog-orders:
                      - data
                    x-apidog-ignore-properties: []
          headers:
            X-Request-Id:
              schema:
                type: string
          x-apidog-name: OK
        '201':
          description: Outlet baru dibuat (CREATE).
          content:
            application/json:
              schema:
                allOf:
                  - *ref_0
                  - type: object
                    properties:
                      data: *ref_1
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
              schema: &ref_2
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
              schema: *ref_2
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
              schema: *ref_2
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
              schema: *ref_2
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
              schema: *ref_2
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
              schema: *ref_2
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
              schema: *ref_2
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
              schema: *ref_2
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
              - id: z2p15WER1CgJEOU3vSxD7
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: z2p15WER1CgJEOU3vSxD7
            scopes:
              z2p15WER1CgJEOU3vSxD7:
                bearerAuth: []
      x-apidog-folder: Outlets
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48578225-run
components:
  schemas:
    OutletChangeConfirmRequest:
      type: object
      required:
        - otp
      additionalProperties: false
      properties:
        otp:
          type: string
          pattern: ^[0-9]{6}$
          examples:
            - '123456'
      x-apidog-orders:
        - otp
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    Outlet:
      description: >-
        Detail outlet (OUT-02) — termasuk lokasi, QRIS statis, dan kasir yang
        ditempatkan.
      allOf:
        - $ref: '#/components/schemas/OutletListItem'
        - type: object
          required:
            - location
            - qrString
            - cashiers
            - version
            - updatedAt
          properties:
            location:
              $ref: '#/components/schemas/GeoPoint'
            cityQrisLabel:
              type: string
              maxLength: 15
              description: Label kota di QRIS (tag 60).
            qrString:
              type: string
              description: >-
                QRIS statis outlet (QR-02); dibangun ulang dengan NMID sama bila
                nama tampilan/kota berubah (OUT-04).
            cashiers:
              type: array
              items:
                $ref: '#/components/schemas/OutletCashier'
            version:
              type: integer
              minimum: 1
              description: >-
                Naik setiap perubahan diterapkan; dipakai mendeteksi konflik
                (OUTLET_CHANGE_CONFLICT).
            updatedAt:
              type: string
              format: date-time
          x-apidog-orders:
            - location
            - cityQrisLabel
            - qrString
            - cashiers
            - version
            - updatedAt
          x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletCashier:
      type: object
      required:
        - id
        - name
        - username
        - active
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        username:
          type: string
        active:
          type: boolean
        lastLoginAt:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - id
        - name
        - username
        - active
        - lastLoginAt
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
    OutletListItem:
      type: object
      description: Baris daftar outlet (OUT-02).
      required:
        - id
        - code
        - name
        - displayNameQris
        - address
        - cityCode
        - nmid
        - status
        - isPrimary
        - cashierCount
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        code:
          type: string
          examples:
            - k7q2-01
        name:
          type: string
          examples:
            - Kopi Senja Tebet
        displayNameQris:
          type: string
          maxLength: 25
          examples:
            - KOPI SENJA TEBET
        address:
          type: string
        cityCode:
          type: string
          description: Kode kota/kabupaten (master data `/reference/cities`).
        cityName:
          type: string
        nmid:
          type: string
          description: NMID simulasi outlet, unik global (BC-48).
        status:
          $ref: '#/components/schemas/OutletStatus'
        isPrimary:
          type: boolean
        settlementAccount:
          description: >-
            Rekening pencairan outlet; null hanya untuk data lama yang belum
            punya rekening.
          oneOf:
            - $ref: '#/components/schemas/OutletSettlementAccount'
            - type: 'null'
        cashierCount:
          type: integer
          minimum: 0
          description: Jumlah kasir yang ditempatkan (aktif & nonaktif).
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - code
        - name
        - displayNameQris
        - address
        - cityCode
        - cityName
        - nmid
        - status
        - isPrimary
        - settlementAccount
        - cashierCount
        - createdAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OutletSettlementAccount:
      type: object
      description: >-
        Rekening pencairan outlet (termasking, saldo tidak pernah dikirim;
        BC-32/46).
      required:
        - id
        - accountNumberMasked
        - holderName
        - status
      properties:
        id:
          type: string
          format: uuid
          description: ID rekening simulasi (dipakai sebagai `settlementAccountId`).
        accountNumberMasked:
          type: string
          examples:
            - 1234**7890
        holderName:
          type: string
        status:
          $ref: '#/components/schemas/SimAccountStatus'
      x-apidog-orders:
        - id
        - accountNumberMasked
        - holderName
        - status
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
    OutletStatus:
      type: string
      description: >-
        Status outlet (BC-50), terpisah dari status merchant. INACTIVE = tidak
        bisa membuat QRIS dinamis, checkout POS, atau menerima login kasir;
        pembayaran ke QRIS statis-nya tetap dicatat & disettle.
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
