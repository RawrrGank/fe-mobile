import { Platform } from "react-native";

import { documentMime } from "@/services/upload";
import { mockOnboarding } from "@/mocks/onboarding";
import type { DocumentType, Photo, RevisionNote } from "@/types";
import { data, http, useMock } from "./http";

type ApiDocumentType = "KTP" | "SELFIE_KTP" | "NPWP" | "NIB" | "STORE_FRONT" | "PRODUCT_PHOTO";
type ApiDocument = {
  id: string;
  type: ApiDocumentType;
  reviewStatus: "PENDING" | "VALID" | "INVALID";
  reviewNote?: string | null;
};
export type Application = Draft & {
  id: string;
  status: "DRAFT" | "SUBMITTED" | "IN_REVIEW" | "APPROVED" | "NEED_REVISION" | "REJECTED";
  submittedAt?: string | null;
  documents?: ApiDocument[];
  revisionFields?: string[];
  consents?: ConsentChoices & { termsVersion?: string | null; privacyVersion?: string | null };
};
type Draft = {
  owner?: { name?: string; nik?: string; address?: string };
  business?: {
    businessName?: string;
    displayNameQris?: string;
    businessType?: string;
    city?: string;
    address?: string;
    location?: { lat: number; lng: number };
    monthlyTurnover?: string;
    npwp?: string | null;
    nib?: string | null;
  };
  bankAccount?: { accountNumber?: string; accountHolderName?: string };
};
type ConsentChoices = { agreeTerms: boolean; agreeDataPrivacy: boolean };
type Consent = ConsentChoices & {
  termsVersion?: string;
  privacyVersion?: string;
};
type Summary = { complete: boolean; missing: { message?: string; field?: string }[] };
type City = { code: string; name: string; qrisLabel: string };
type BusinessCategory = { code: string; mcc: string; name: string };

export type OnboardingService = {
  get: (token: string) => Promise<Application>;
  save: (token: string, draft: Draft) => Promise<Application>;
  summary: (token: string) => Promise<Summary>;
  submit: (token: string, consent: Consent) => Promise<Application>;
  upload: (token: string, type: ApiDocumentType, photo: Photo) => Promise<ApiDocument>;
  remove: (token: string, id: string) => Promise<void>;
  categories: (token: string) => Promise<BusinessCategory[]>;
  cities: (token: string) => Promise<City[]>;
};

const path = "/onboarding/application";
const realOnboarding: OnboardingService = {
  get: (token) => data(path, { token }),
  save: (token, body) => data(path, { token, method: "PUT", body }),
  summary: (token) => data(`${path}/summary`, { token }),
  submit: (token, body) => data(`${path}/submit`, { token, method: "POST", body }),
  upload: async (token, type, photo) => {
    const mime = documentMime(photo);
    const form = new FormData();
    form.append("type", type);
    if (Platform.OS === "web") {
      const response = await fetch(photo.uri);
      if (!response.ok) throw new Error("Berkas yang dipilih tidak dapat dibaca.");
      form.append("file", await response.blob(), photo.fileName);
    } else {
      // React Native FormData accepts a native URI descriptor.
      form.append("file", { uri: photo.uri, name: photo.fileName, type: mime } as unknown as Blob);
    }
    return data(`${path}/documents`, { token, method: "POST", form });
  },
  remove: (token, id) => http(`${path}/documents/${encodeURIComponent(id)}`, { token, method: "DELETE" }),
  // TODO(BE): konfirmasi kebutuhan bearer; deskripsi dan security: [] berbeda.
  categories: (token) => data("/reference/business-types", { token }),
  cities: (token) => data("/reference/cities", { token }),
};

export const onboarding = useMock ? mockOnboarding : realOnboarding;

export const photoTypes: Partial<Record<DocumentType, ApiDocumentType>> = {
  STOREFRONT: "STORE_FRONT",
  PRODUCT_ACTIVITY: "PRODUCT_PHOTO",
};

export function revisionNotes(application: Application): RevisionNote[] {
  const notes: RevisionNote[] = [];
  for (const type of ["STOREFRONT", "PRODUCT_ACTIVITY"] as const) {
    const doc = application.documents?.find((entry) => entry.type === photoTypes[type] && entry.reviewStatus === "INVALID");
    if (doc) {
      notes.push({
        type,
        title: type === "STOREFRONT" ? "Foto lokasi usaha" : "Foto contoh produk",
        note: doc.reviewNote ?? "Unggah ulang dokumen ini.",
      });
    }
  }
  return notes;
}
