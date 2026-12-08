import type { BusinessScale, BusinessType, DocumentType } from "@/types";

/** Copy taken 1:1 from the prototype (onb-besar, onb-info, onb-foto). */

export const BUSINESS_SCALES: { code: BusinessScale; title: string; description: string }[] = [
  { code: "UMI", title: "Usaha Mikro/UMI", description: "Omset usaha lebih kecil dari Rp300 juta per tahun." },
  { code: "UKE", title: "Usaha Kecil/UKE", description: "Omset usaha antara Rp300 juta - Rp2,5 miliar per tahun." },
  { code: "UME", title: "Usaha Menengah/UME", description: "Omset usaha antara Rp2,5 miliar - Rp50 miliar per tahun" },
  { code: "UBE", title: "Usaha Besar/UBE", description: "Omset usaha lebih besar dari Rp50 miliar per tahun" },
];
export const scaleTitle = (c?: BusinessScale | null) => BUSINESS_SCALES.find((s) => s.code === c)?.title ?? "";

export const BUSINESS_TYPES: { code: BusinessType; label: string }[] = [
  { code: "INDIVIDUAL", label: "Perorangan" },
  { code: "LEGAL_ENTITY", label: "Badan usaha (CV/PT)" },
];
export const businessTypeLabel = (c?: BusinessType | null) => BUSINESS_TYPES.find((t) => t.code === c)?.label ?? "";

export const PHOTO_SLOTS: { type: DocumentType; title: string; hint: string; required: boolean; showExamples: boolean }[] = [
  {
    type: "STOREFRONT",
    title: "Lokasi usaha",
    hint: "Pastiin untuk ambil foto di tempat terang dan bangunan tokonya terlihat jelas.",
    required: true,
    showExamples: true,
  },
  { type: "PRODUCT_ACTIVITY", title: "Contoh produk", hint: "Foto barang atau menu yang kamu jual.", required: true, showExamples: false },
  {
    type: "SUPPORTING_DOC",
    title: "Dokumen pendukung (opsional)",
    hint: "NIB, SKU, atau surat keterangan usaha jika ada.",
    required: false,
    showExamples: false,
  },
];
export const photoTitle = (t: DocumentType) =>
  PHOTO_SLOTS.find((p) => p.type === t)?.title.replace(" (opsional)", "") ?? t;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
