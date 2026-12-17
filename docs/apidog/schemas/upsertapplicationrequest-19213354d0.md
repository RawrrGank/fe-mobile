# UpsertApplicationRequest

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
    UpsertApplicationRequest:
      type: object
      description: Simpan draft per langkah (ONB-01). Kirim hanya bagian yang diubah.
      additionalProperties: false
      properties:
        owner:
          $ref: '#/components/schemas/ApplicationOwnerData'
        business:
          $ref: '#/components/schemas/ApplicationBusinessData'
        bankAccount:
          $ref: '#/components/schemas/ApplicationBankAccount'
      x-apidog-orders:
        - owner
        - business
        - bankAccount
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
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
