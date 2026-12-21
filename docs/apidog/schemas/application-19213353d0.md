# Application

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
        status: &ref_0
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
          items:
            $ref: '#/components/schemas/RevisionField'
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
      x-apidog-folder: ''
    ApplicationStatusEvent:
      type: object
      required:
        - status
        - at
      properties:
        status: *ref_0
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
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
