import { PHOTO_SLOTS, photoTitle } from "@/constants/onboarding";
import { fieldErrors } from "@/lib/errors";
import type { MdrTariff } from "@/lib/mdr";
import { mockOnboarding } from "@/mocks/onboarding";
import type { Address, DocumentType, MonthlyTurnover, Photo, RevisionNote } from "@/types";
import { ApiError, data, http, useMock } from "./http";
import { appendUploadFile, documentMime } from "./upload";

export type ApiDocumentType = "KTP" | "SELFIE_KTP" | "NPWP" | "NIB" | "STORE_FRONT" | "PRODUCT_PHOTO";
export type ApiDocument = {
  id: string;
  type: ApiDocumentType;
  reviewStatus: "PENDING" | "VALID" | "INVALID";
  fileName?: string;
  reviewNote?: string | null;
};
export type Application = Draft & {
  id: string;
  status: "DRAFT" | "SUBMITTED" | "IN_REVIEW" | "APPROVED" | "NEED_REVISION" | "REJECTED";
  applicationNumber?: string | null;
  statusHistory?: { status: Application["status"]; at: string; note?: string | null }[];
  revisionDeadline?: string | null;
  decidedAt?: string | null;
  draftExpiresAt?: string | null;
  submittedAt?: string | null;
  documents?: ApiDocument[];
  revisionFields?: string[];
  consents?: ConsentChoices & { termsVersion?: string | null; privacyVersion?: string | null };
};
export type Draft = {
  owner?: { name?: string; nik?: string; address?: string };
  business?: {
    businessName?: string;
    displayNameQris?: string;
    businessType?: string;
    city?: string;
    address?: string;
    location?: Address["location"];
    monthlyTurnover?: MonthlyTurnover;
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
export type Summary = { complete: boolean; missing: { message?: string; field?: string; section?: string }[] };
type City = { code: string; name: string; qrisLabel: string };
type BusinessCategory = { code: string; mcc: string; name: string };
type BankAccountCheck = {
  status: "VALID" | "NOT_FOUND" | "ALREADY_LINKED";
  phoneMatches: boolean | null;
  holderNameMasked: string | null;
};

export type OnboardingService = {
  checkBankAccount: (body: { accountNumber: string; phone: string }) => Promise<BankAccountCheck>;
  get: (token: string) => Promise<Application>;
  save: (token: string, draft: Draft) => Promise<Application>;
  summary: (token: string) => Promise<Summary>;
  submit: (token: string, consent: Consent) => Promise<Application>;
  upload: (token: string, type: ApiDocumentType, photo: Photo) => Promise<ApiDocument>;
  preview: (token: string, id: string) => Promise<{ url: string; expiresAt: string }>;
  remove: (token: string, id: string) => Promise<void>;
  categories: (token: string) => Promise<BusinessCategory[]>;
  cities: (token: string) => Promise<City[]>;
  mdrTariffs: (token: string) => Promise<MdrTariff[]>;
};

const path = "/onboarding/application";
const realOnboarding: OnboardingService = {
  checkBankAccount: (body) => data("/onboarding/bank-account/check", { method: "POST", body }),
  get: (token) => data(path, { token }),
  save: (token, body) => data(path, { token, method: "PUT", body }),
  summary: (token) => data(`${path}/summary`, { token }),
  submit: (token, body) => data(`${path}/submit`, { token, method: "POST", body }),
  upload: async (token, type, photo) => {
    documentMime(photo);
    const form = new FormData();
    form.append("type", type);
    await appendUploadFile(form, photo);
    return data(`${path}/documents`, { token, method: "POST", form });
  },
  preview: (token, id) => data(`${path}/documents/${encodeURIComponent(id)}/signed-url`, { token }),
  remove: (token, id) => http(`${path}/documents/${encodeURIComponent(id)}`, { token, method: "DELETE" }),
  // TODO(BE): konfirmasi kebutuhan bearer; deskripsi dan security: [] berbeda.
  categories: (token) => data("/reference/business-types", { token }),
  cities: (token) => data("/reference/cities", { token }),
  mdrTariffs: (token) => data("/reference/mdr-tariffs", { token }),
};

export const onboarding = useMock ? mockOnboarding : realOnboarding;

const bankErrors: Record<string, string> = {
  BANK_ACCOUNT_NOT_FOUND: "Nomor rekening tidak terdaftar atau sudah tidak aktif di BNI wondr.",
  BANK_ACCOUNT_ALREADY_LINKED: "Rekening ini sudah dipakai merchant lain.",
  BANK_ACCOUNT_HOLDER_MISMATCH: "Nama pemilik rekening harus sama dengan data BNI wondr.",
};

export function bankAccountError(code?: string) {
  return code ? bankErrors[code] : undefined;
}

export function applicationFieldErrors(failure: unknown) {
  const fields = fieldErrors(failure);
  if (failure instanceof ApiError) {
    const message = bankAccountError(failure.code);
    if (message && !Object.keys(fields).length) {
      const field = failure.code === "BANK_ACCOUNT_HOLDER_MISMATCH"
        ? "bankAccount.accountHolderName" : "bankAccount.accountNumber";
      fields[field] = message;
    }
  }
  return fields;
}

export const documentTitles: Record<ApiDocumentType, string> = {
  KTP: "foto KTP", SELFIE_KTP: "selfie dengan KTP", STORE_FRONT: "foto tampak depan usaha",
  PRODUCT_PHOTO: "foto produk atau aktivitas usaha", NPWP: "NPWP", NIB: "NIB",
};

export function isDocumentType(type: string): type is ApiDocumentType {
  return Object.hasOwn(documentTitles, type);
}

export const photoTypes: Record<DocumentType, ApiDocumentType> = {
  KTP: "KTP",
  SELFIE_KTP: "SELFIE_KTP",
  STOREFRONT: "STORE_FRONT",
  PRODUCT_ACTIVITY: "PRODUCT_PHOTO",
  NPWP: "NPWP",
  NIB: "NIB",
};

export function revisionNotes(application: Application): RevisionNote[] {
  const notes: RevisionNote[] = [];
  for (const { type } of PHOTO_SLOTS) {
    const doc = application.documents?.find((entry) => entry.type === photoTypes[type] && entry.reviewStatus === "INVALID");
    if (doc) {
      notes.push({
        type,
        title: photoTitle(type),
        note: doc.reviewNote ?? "Unggah ulang dokumen ini.",
      });
    }
  }
  return notes;
}
