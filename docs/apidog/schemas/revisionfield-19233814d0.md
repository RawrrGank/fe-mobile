# RevisionField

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
  securitySchemes: {}
servers:
  - url: ''
    description: Testing Local
  - url: ''
    description: Prod
security: []

```
