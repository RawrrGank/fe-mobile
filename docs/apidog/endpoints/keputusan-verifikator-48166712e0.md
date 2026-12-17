# Keputusan verifikator

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /backoffice/applications/{applicationId}/decision:
    post:
      summary: Keputusan verifikator
      deprecated: false
      description: >-
        Approve / reject / minta revisi (BC-09). APPROVE menjalankan QR-01 dalam
        satu transaksi (merchant ACTIVE + MID/NMID/kode + QRIS statis + tautan
        rekening simulasi wondr sebagai rekening pencairan). Gagal bila berkas
        belum ditinjau (DOCUMENTS_NOT_REVIEWED), transisi tak sah
        (INVALID_STATUS_TRANSITION), atau rekening simulasi tidak valid lagi
        (ONB-12: BANK_ACCOUNT_NOT_FOUND / BANK_ACCOUNT_HOLDER_MISMATCH /
        BANK_ACCOUNT_ALREADY_LINKED) — minta revisi field bankAccount.
      operationId: decideApplication
      tags:
        - Backoffice
        - Backoffice
      parameters:
        - name: applicationId
          in: path
          description: ID pengajuan (UUID).
          required: true
          example: ''
          schema:
            type: string
            format: uuid
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/VerifierDecisionRequest'
      responses:
        '200':
          description: Keputusan diterapkan.
          content:
            application/json:
              schema:
                allOf:
                  - $ref: '#/components/schemas/SuccessEnvelope'
                  - type: object
                    properties:
                      data:
                        $ref: '#/components/schemas/Application'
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
              - id: 3Bjng1e7H19EFyvs_chea
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: 3Bjng1e7H19EFyvs_chea
            scopes:
              3Bjng1e7H19EFyvs_chea:
                bearerAuth: []
      x-apidog-folder: Backoffice
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1427144/apis/api-48166712-run
components:
  schemas:
    VerifierDecisionRequest:
      type: object
      required:
        - decision
      additionalProperties: false
      properties:
        decision:
          type: string
          enum:
            - APPROVE
            - REJECT
            - REQUEST_REVISION
        note:
          type: string
          description: Catatan untuk pemohon (ONB-05).
        rejectionReason:
          type: string
          description: Wajib bila REJECT (ONB-10).
        revisionFields:
          type: array
          items: &ref_1
            $ref: '#/components/schemas/RevisionField'
          description: Wajib bila REQUEST_REVISION (ONB-06).
        revisionDeadlineDays:
          type: integer
          default: 14
          description: Batas revisi (ONB-06).
      x-apidog-orders:
        - decision
        - note
        - rejectionReason
        - revisionFields
        - revisionDeadlineDays
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    RevisionField:
      type: string
      description: >-
        Path field/berkas yang ditandai verifikator untuk direvisi (ONB-06,
        BC-07). Saat NEED_REVISION hanya path ini yang boleh diubah lewat PUT
        /onboarding/application dan unggah/hapus berkas.
      enum:
        - owner.name
        - owner.nik
        - owner.address
        - business.businessName
        - business.displayNameQris
        - business.businessType
        - business.city
        - business.address
        - business.location
        - business.monthlyTurnover
        - business.npwp
        - business.nib
        - bankAccount.accountNumber
        - bankAccount.accountHolderName
        - documents.KTP
        - documents.SELFIE_KTP
        - documents.NPWP
        - documents.NIB
        - documents.STORE_FRONT
        - documents.PRODUCT_PHOTO
      x-apidog-folder: ''
    Application:
      type: object
      required:
        - id
        - status
        - createdAt
        - updatedAt
      properties:
        id:
          type: string
          format: uuid
        status: &ref_2
          $ref: '#/components/schemas/ApplicationStatus'
        applicationNumber:
          type: string
          description: REG-YYYYMMDD-NNNN (dibuat saat SUBMITTED; ONB-04).
          nullable: true
        owner:
          $ref: '#/components/schemas/ApplicationOwnerData'
        business:
          $ref: '#/components/schemas/ApplicationBusinessData'
        bankAccount:
          $ref: '#/components/schemas/ApplicationBankAccount'
        documents:
          type: array
          items:
            $ref: '#/components/schemas/ApplicationDocument'
        consents:
          $ref: '#/components/schemas/ConsentRecord'
        statusHistory:
          type: array
          items:
            $ref: '#/components/schemas/ApplicationStatusEvent'
        revisionFields:
          type: array
          items: *ref_1
          description: Field/berkas yang harus direvisi saat NEED_REVISION (ONB-06).
        revisionDeadline:
          type: string
          format: date-time
          description: Batas 14 hari; lewat = auto-REJECTED (ONB-06).
          nullable: true
        draftExpiresAt:
          type: string
          format: date-time
          description: Draft tak dilanjut 30 hari = dihapus (ONB-01).
          nullable: true
        submittedAt:
          type: string
          format: date-time
          nullable: true
        decidedAt:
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
        - status
        - applicationNumber
        - owner
        - business
        - bankAccount
        - documents
        - consents
        - statusHistory
        - revisionFields
        - revisionDeadline
        - draftExpiresAt
        - submittedAt
        - decidedAt
        - createdAt
        - updatedAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ApplicationStatusEvent:
      type: object
      required:
        - status
        - at
      properties:
        status: *ref_2
        at:
          type: string
          format: date-time
        note:
          type: string
          description: Catatan verifikator / ETA fase (ONB-05).
          nullable: true
        actor:
          type: string
          description: Pelaku (verifier/sistem).
          nullable: true
      x-apidog-orders:
        - status
        - at
        - note
        - actor
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ConsentRecord:
      type: object
      description: >-
        Dua persetujuan terpisah (UU PDP) dicatat beserta waktu & versi (ONB-04,
        BC-11).
      properties:
        agreeTerms:
          type: boolean
        agreeDataPrivacy:
          type: boolean
        termsVersion:
          type: string
          nullable: true
        privacyVersion:
          type: string
          nullable: true
        agreedAt:
          type: string
          format: date-time
          nullable: true
      x-apidog-orders:
        - agreeTerms
        - agreeDataPrivacy
        - termsVersion
        - privacyVersion
        - agreedAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ApplicationDocument:
      type: object
      required:
        - id
        - type
        - reviewStatus
      properties:
        id:
          type: string
          format: uuid
        type:
          $ref: '#/components/schemas/DocumentType'
        fileName:
          type: string
        contentType:
          type: string
          examples:
            - image/jpeg
        sizeBytes:
          type: integer
        uploadedAt:
          type: string
          format: date-time
        reviewStatus:
          $ref: '#/components/schemas/DocumentReviewStatus'
        reviewNote:
          type: string
          description: Catatan verifikator (saat INVALID/NEED_REVISION).
          nullable: true
      x-apidog-orders:
        - id
        - type
        - fileName
        - contentType
        - sizeBytes
        - uploadedAt
        - reviewStatus
        - reviewNote
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    DocumentReviewStatus:
      type: string
      description: Hasil review berkas oleh verifikator.
      enum:
        - PENDING
        - VALID
        - INVALID
      x-apidog-folder: ''
    DocumentType:
      type: string
      description: Jenis berkas KYC/KYB (ONB-03).
      enum:
        - KTP
        - SELFIE_KTP
        - NPWP
        - NIB
        - STORE_FRONT
        - PRODUCT_PHOTO
      x-apidog-folder: ''
    ApplicationBankAccount:
      type: object
      description: >-
        Rekening pencairan BNI atas nama pemilik (BC-03). Nomor dimasking pada
        respons.
      properties:
        accountNumber:
          type: string
          description: Nomor rekening BNI (digit). Respons termasking.
          examples:
            - 1234****7890
        accountHolderName:
          type: string
      x-apidog-orders:
        - accountNumber
        - accountHolderName
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ApplicationBusinessData:
      type: object
      properties:
        businessName:
          type: string
        displayNameQris:
          type: string
          maxLength: 25
          description: >-
            Nama tampil QRIS (≤25; huruf, angka, spasi, titik, koma, dash)
            (ONB-02, QR-01).
        businessType:
          type: string
          description: Kode jenis_usaha (lookup → MCC; Reference).
        city:
          type: string
          description: Kode kota/kabupaten (lookup → label QRIS ≤15).
        address:
          type: string
        location:
          $ref: '#/components/schemas/GeoPoint'
        monthlyTurnover:
          type: string
          enum:
            - UP_TO_5JT
            - 5JT_TO_50JT
            - 50JT_TO_167JT
            - 167JT_TO_1250JT
            - 1250JT_TO_4170JT
          description: >-
            Bracket omzet/bulan → skala usaha untuk tarif MDR (QR-08). ASUMSI
            batas PP 7/2021 dibagi 12: UP_TO_5JT, 5JT_TO_50JT, 50JT_TO_167JT =
            MIKRO; 167JT_TO_1250JT = KECIL; 1250JT_TO_4170JT = MENENGAH.
        npwp:
          type: string
          description: Opsional, 15–16 digit bila diisi (ONB-02).
          nullable: true
        nib:
          type: string
          description: Opsional, 13 digit bila diisi (ONB-02).
          nullable: true
      x-apidog-orders:
        - businessName
        - displayNameQris
        - businessType
        - city
        - address
        - location
        - monthlyTurnover
        - npwp
        - nib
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
    ApplicationOwnerData:
      type: object
      description: >-
        Data pemilik (NIK dimasking pada respons; BC-32). Diisi otomatis dari
        rekening simulasi wondr saat `bankAccount.accountNumber` disimpan
        (ONB-12), sehingga klien tidak wajib mengirimnya.
      properties:
        name:
          type: string
          examples:
            - Budi Santoso
        nik:
          type: string
          description: 16 digit (ONB-02). Request=penuh; respons=termasking.
          examples:
            - 3201********0001
        address:
          type: string
      x-apidog-orders:
        - name
        - nik
        - address
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ApplicationStatus:
      type: string
      description: >-
        Status pengajuan onboarding (BC-06). Transisi
        DRAFT→SUBMITTED→IN_REVIEW→{APPROVED,NEED_REVISION,REJECTED};
        NEED_REVISION→SUBMITTED.
      enum:
        - DRAFT
        - SUBMITTED
        - IN_REVIEW
        - NEED_REVISION
        - APPROVED
        - REJECTED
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
