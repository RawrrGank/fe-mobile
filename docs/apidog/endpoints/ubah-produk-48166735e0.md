# Ubah produk

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /pos/products/{productId}:
    patch:
      summary: Ubah produk
      deprecated: false
      description: >-
        Ubah field yang dikirim saja; field lain tetap. initialStock hanya
        berlaku saat create. Perubahan tidak memengaruhi order, struk, atau
        riwayat yang sudah ada (BC-24).
      operationId: updateProduct
      tags:
        - POS - Catalog
        - POS - Catalog
      parameters:
        - name: productId
          in: path
          description: ID produk (UUID).
          required: true
          example: ''
          schema:
            type: string
            format: uuid
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ProductUpdateRequest'
      responses:
        '200':
          description: Produk diubah.
          content:
            application/json:
              schema:
                allOf:
                  - $ref: '#/components/schemas/SuccessEnvelope'
                  - type: object
                    properties:
                      data:
                        $ref: '#/components/schemas/Product'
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
              - id: jQwl7hEQCvHvopBRumc4c
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: jQwl7hEQCvHvopBRumc4c
            scopes:
              jQwl7hEQCvHvopBRumc4c:
                bearerAuth: []
      x-apidog-folder: POS - Catalog
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48166735-run
components:
  schemas:
    ProductUpdateRequest:
      type: object
      minProperties: 1
      additionalProperties: false
      properties:
        categoryId:
          type: string
          format: uuid
        name:
          type: string
          minLength: 1
          maxLength: 150
          pattern: \S
        sku:
          type: string
          maxLength: 50
          nullable: true
        sellPrice:
          type: integer
          minimum: 1
          maximum: 999999999999
        costPrice:
          type: integer
          minimum: 0
          maximum: 999999999999
          nullable: true
        unit:
          type: string
          minLength: 1
          maxLength: 20
          pattern: \S
        description:
          type: string
          maxLength: 1000
          nullable: true
        unlimitedStock:
          type: boolean
        minStockThreshold:
          type: integer
          minimum: 0
          maximum: 9999999999
          nullable: true
      x-apidog-orders:
        - categoryId
        - name
        - sku
        - sellPrice
        - costPrice
        - unit
        - description
        - unlimitedStock
        - minStockThreshold
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    Product:
      type: object
      required:
        - id
        - categoryId
        - name
        - sellPrice
        - active
        - unlimitedStock
      properties:
        id:
          type: string
          format: uuid
        outletId:
          type: string
          format: uuid
          description: Outlet pemilik produk (katalog per outlet, PRD-11).
          nullable: true
        categoryId:
          type: string
          format: uuid
        name:
          type: string
          description: Unik per outlet di antara produk aktif (PRD-02, PRD-11).
        sku:
          type: string
          description: Opsional, unik per outlet bila diisi (PRD-02, PRD-11).
          nullable: true
        sellPrice:
          type: integer
          minimum: 1
          description: Harga jual, min Rp1 (PRD-02).
        costPrice:
          type: integer
          description: Harga modal, opsional (POS-11).
          nullable: true
        unit:
          type: string
          examples:
            - pcs
        description:
          type: string
          nullable: true
        images:
          type: array
          maxItems: 3
          items:
            $ref: '#/components/schemas/ProductImage'
        active:
          type: boolean
          description: Nonaktif = tak muncul di grid POS, tetap di riwayat (PRD-03).
        stockCurrent:
          type: integer
          description: >-
            Stok di outlet pemilik produk (katalog per outlet, PRD-11). Selalu 0
            untuk produk tanpa stok.
        stockOutletId:
          type: string
          format: uuid
          description: Outlet acuan `stockCurrent` = outlet pemilik produk (PRD-11).
        stockTotal:
          type: integer
          description: >-
            Jumlah stok produk (= stok outlet pemiliknya, karena produk milik
            satu outlet). Hanya untuk OWNER.
        outletStocks:
          type: array
          description: >-
            Rincian stok di outlet pemilik produk (satu entri). Hanya di detail
            produk untuk OWNER (GET/PATCH produk, adjust stok).
          items:
            $ref: '#/components/schemas/ProductOutletStock'
        unlimitedStock:
          type: boolean
          description: true untuk jasa/stok tak terbatas (PRD-04).
        minStockThreshold:
          type: integer
          description: Ambang stok menipis (PRD-06).
          nullable: true
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - outletId
        - categoryId
        - name
        - sku
        - sellPrice
        - costPrice
        - unit
        - description
        - images
        - active
        - stockCurrent
        - stockOutletId
        - stockTotal
        - outletStocks
        - unlimitedStock
        - minStockThreshold
        - createdAt
        - updatedAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ProductOutletStock:
      type: object
      required:
        - outlet
        - stockCurrent
        - low
      properties:
        outlet:
          allOf:
            - $ref: '#/components/schemas/OutletRef'
            - type: object
              properties:
                status:
                  $ref: '#/components/schemas/OutletStatus'
              x-apidog-orders:
                - status
              x-apidog-ignore-properties: []
        stockCurrent:
          type: integer
          description: Outlet tanpa catatan stok = 0.
        low:
          type: boolean
          description: true bila stok ≤ `minStockThreshold` produk.
      x-apidog-orders:
        - outlet
        - stockCurrent
        - low
      x-apidog-ignore-properties: []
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
    ProductImage:
      type: object
      required:
        - id
        - url
      properties:
        id:
          type: string
          format: uuid
        url:
          type: string
          format: uri
        position:
          type: integer
          minimum: 1
          maximum: 3
      x-apidog-orders:
        - id
        - url
        - position
      x-apidog-ignore-properties: []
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
