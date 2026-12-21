# Checkout tunai

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /pos/orders/checkout/cash:
    post:
      summary: Checkout tunai
      deprecated: false
      description: >-
        Bayar tunai ≥ total; hitung kembalian; order langsung PAID (POS-03).
        Konkurensi stok di-handle server. Order dicatat di outlet kasir (token)
        atau outlet pilihan OWNER (`outletId`, kosong = outlet utama; BC-48).
        Outlet nonaktif → 409 OUTLET_INACTIVE.
      operationId: checkoutCash
      tags:
        - POS - Orders
        - POS - Orders
      parameters: []
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CheckoutCashRequest'
      responses:
        '201':
          description: Order PAID.
          content:
            application/json:
              schema:
                allOf:
                  - $ref: '#/components/schemas/SuccessEnvelope'
                  - type: object
                    properties:
                      data:
                        $ref: '#/components/schemas/Order'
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
          x-apidog-name: Parameter Error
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
              - id: JHK-39c8tdr1jnz4cdAXt
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: JHK-39c8tdr1jnz4cdAXt
            scopes:
              JHK-39c8tdr1jnz4cdAXt:
                bearerAuth: []
      x-apidog-folder: POS - Orders
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48166751-run
components:
  schemas:
    CheckoutCashRequest:
      type: object
      required:
        - items
        - cashReceived
      additionalProperties: false
      properties:
        items:
          type: array
          minItems: 1
          items:
            $ref: '#/components/schemas/CartItemInput'
        cashReceived:
          type: integer
          minimum: 0
          description: ≥ total (CASH_INSUFFICIENT bila kurang) (POS-03).
        discount:
          $ref: '#/components/schemas/DiscountInput'
        orderNote:
          type: string
        outletId:
          $ref: '#/components/schemas/CheckoutOutletId'
      x-apidog-orders:
        - items
        - cashReceived
        - discount
        - orderNote
        - outletId
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    CheckoutOutletId:
      type: string
      format: uuid
      description: >-
        Outlet transaksi (BC-48). OWNER: kosong = outlet utama. CASHIER: selalu
        outlet dari token, nilai ini diabaikan. Outlet INACTIVE → 409
        OUTLET_INACTIVE; outlet bukan milik merchant → 404 OUTLET_NOT_FOUND.
      x-apidog-folder: ''
    DiscountInput:
      type: object
      required:
        - type
        - value
      additionalProperties: false
      description: Diskon per transaksi (POS-09). Tak boleh membuat total negatif.
      properties:
        type:
          type: string
          enum:
            - NOMINAL
            - PERCENT
        value:
          type: integer
          minimum: 0
      x-apidog-orders:
        - type
        - value
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    CartItemInput:
      type: object
      required:
        - productId
        - quantity
      additionalProperties: false
      properties:
        productId:
          type: string
          format: uuid
        quantity:
          type: integer
          minimum: 1
        note:
          type: string
      x-apidog-orders:
        - productId
        - quantity
        - note
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    Order:
      type: object
      required:
        - id
        - orderNumber
        - status
        - method
        - grossTotal
        - netTotal
        - items
        - createdAt
      properties:
        id:
          type: string
          format: uuid
        orderNumber:
          type: string
          description: TRX-YYYYMMDD-NNNN, reset harian per merchant (POS-06).
        cashierId:
          type: string
          format: uuid
          nullable: true
        cashierName:
          type: string
        status:
          $ref: '#/components/schemas/OrderStatus'
        method:
          $ref: '#/components/schemas/PaymentMethod'
        grossTotal:
          type: integer
          description: Sebelum diskon.
        discount:
          type: integer
        netTotal:
          type: integer
        cashReceived:
          type: integer
          nullable: true
        change:
          type: integer
          nullable: true
        items:
          type: array
          items:
            $ref: '#/components/schemas/OrderItem'
        note:
          type: string
          nullable: true
        payment:
          $ref: '#/components/schemas/OrderPayment'
        createdAt:
          type: string
          format: date-time
        completedAt:
          type: string
          format: date-time
          nullable: true
        refundedAt:
          type: string
          format: date-time
          nullable: true
        refundReason:
          type: string
          nullable: true
        outlet:
          $ref: '#/components/schemas/OutletRef'
          description: Outlet tempat order dibuat; tetap walau kasir dipindah (CSH-04).
      x-apidog-orders:
        - id
        - orderNumber
        - cashierId
        - cashierName
        - status
        - method
        - grossTotal
        - discount
        - netTotal
        - cashReceived
        - change
        - items
        - note
        - payment
        - createdAt
        - completedAt
        - refundedAt
        - refundReason
        - outlet
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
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
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    OrderPayment:
      type: object
      properties:
        paymentId:
          type: string
          format: uuid
          nullable: true
        status:
          $ref: '#/components/schemas/PaymentStatus'
        qrString:
          type: string
          description: QRIS dinamis bila metode QRIS.
          nullable: true
        validityPeriod:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - paymentId
        - status
        - qrString
        - validityPeriod
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    PaymentStatus:
      type: string
      description: >-
        REKONSILIASI: boilerplate `{PENDING,SUCCESS,FAILED,EXPIRED}` → PRD
        (BC-40). `FAILED` dibuang (callback gagal QR-15 = log-only, bukan
        status). Hanya SUCCESS dihitung di dashboard/analitik/mutasi default.
      enum:
        - PENDING
        - SUCCESS
        - EXPIRED
        - CANCELLED
        - NEEDS_REVIEW
      x-apidog-folder: ''
    OrderItem:
      type: object
      required:
        - productId
        - name
        - sellPrice
        - quantity
        - total
      properties:
        productId:
          type: string
          format: uuid
        name:
          type: string
          description: Snapshot nama saat transaksi (BC-24).
        sellPrice:
          type: integer
          description: Snapshot harga jual (BC-24).
        costPrice:
          type: integer
          description: Snapshot harga modal (BC-24).
          nullable: true
        quantity:
          type: integer
        unit:
          type: string
        total:
          type: integer
      x-apidog-orders:
        - productId
        - name
        - sellPrice
        - costPrice
        - quantity
        - unit
        - total
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    PaymentMethod:
      type: string
      description: Metode bayar. CASH hanya pada order POS; QRIS pada semua sumber.
      enum:
        - CASH
        - QRIS
      x-apidog-folder: ''
    OrderStatus:
      type: string
      description: >-
        Status order POS (BC-22). Tunai→PAID; QRIS
        PENDING→{PAID,EXPIRED,CANCELLED}; PAID→REFUNDED.
      enum:
        - PENDING
        - PAID
        - EXPIRED
        - CANCELLED
        - REFUNDED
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
