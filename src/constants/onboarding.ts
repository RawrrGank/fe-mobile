import type { BusinessDocumentType, BusinessScale, BusinessType, DocumentType, MonthlyTurnover } from "@/types";

export const REAPPLY_WAIT_MS = 30 * 24 * 60 * 60 * 1000;

/** Copy taken 1:1 from the prototype (onb-besar, onb-info, onb-foto). */

export const BUSINESS_SCALES: { code: BusinessScale; title: string; description: string }[] = [
  { code: "UMI", title: "Usaha Mikro/UMI", description: "Omset usaha lebih kecil dari Rp300 juta per tahun." },
  { code: "UKE", title: "Usaha Kecil/UKE", description: "Omset usaha antara Rp300 juta - Rp2,5 miliar per tahun." },
  { code: "UME", title: "Usaha Menengah/UME", description: "Omset usaha antara Rp2,5 miliar - Rp50 miliar per tahun" },
  { code: "UBE", title: "Usaha Besar/UBE", description: "Omset usaha lebih besar dari Rp50 miliar per tahun" },
];
export const scaleTitle = (c?: BusinessScale | null) => BUSINESS_SCALES.find((s) => s.code === c)?.title ?? "";

export const MONTHLY_TURNOVER_OPTIONS: { value: MonthlyTurnover; label: string }[] = [
  { value: "UP_TO_5JT", label: "Sampai Rp5 juta" },
  { value: "5JT_TO_50JT", label: "Di atas Rp5 juta sampai Rp50 juta" },
  { value: "50JT_TO_167JT", label: "Di atas Rp50 juta sampai Rp167 juta" },
  { value: "167JT_TO_1250JT", label: "Di atas Rp167 juta sampai Rp1,25 miliar" },
  { value: "1250JT_TO_4170JT", label: "Di atas Rp1,25 miliar sampai Rp4,17 miliar" },
];

export const BUSINESS_TYPES: { code: BusinessType; label: string }[] = [
  { code: "INDIVIDUAL", label: "Perorangan" },
  { code: "LEGAL_ENTITY", label: "Badan usaha (CV/PT)" },
];
export const businessTypeLabel = (c?: BusinessType | null) => BUSINESS_TYPES.find((t) => t.code === c)?.label ?? "";

export const BUSINESS_DOCUMENTS = [
  { type: "NPWP", title: "NPWP", digits: [15, 16] },
  { type: "NIB", title: "NIB", digits: [13] },
] satisfies { type: BusinessDocumentType; title: string; digits: number[] }[];

export const PHOTO_SLOTS: {
  type: DocumentType; title: string; hint: string; required: boolean; showExamples: boolean; liveOnly?: boolean;
}[] = [
  {
    type: "KTP",
    title: "Foto KTP pemilik",
    hint: "Pastikan seluruh bagian KTP terlihat jelas dan tidak terpotong.",
    required: true,
    showExamples: false,
    liveOnly: true,
  },
  {
    type: "SELFIE_KTP",
    title: "Selfie dengan KTP",
    hint: "Pegang KTP di samping wajah. Pastikan wajah dan KTP terlihat jelas.",
    required: true,
    showExamples: false,
    liveOnly: true,
  },
  {
    type: "STOREFRONT",
    title: "Lokasi usaha",
    hint: "Pastiin untuk ambil foto di tempat terang dan bangunan tokonya terlihat jelas.",
    required: true,
    showExamples: true,
  },
  { type: "PRODUCT_ACTIVITY", title: "Contoh produk", hint: "Foto barang atau menu yang kamu jual.", required: true, showExamples: false },
  ...BUSINESS_DOCUMENTS.map(({ type, title }) => ({
    type,
    title: `${title} (opsional)`,
    hint: `Ambil foto dokumen ${title} atau pilih dari galeri.`,
    required: false,
    showExamples: false,
  })),
];
export const photoTitle = (t: DocumentType) =>
  PHOTO_SLOTS.find((p) => p.type === t)?.title.replace(" (opsional)", "") ?? t;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
