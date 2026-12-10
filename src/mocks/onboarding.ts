import type { Application, OnboardingService } from "@/services/onboarding";
import { ApiError } from "@/services/http";
import { documentMime } from "@/services/upload";
import { CATEGORIES, REGIONS } from "./fixtures";

const newApplication = (): Application => ({
  id: "mock-application",
  status: "DRAFT",
  documents: [
    { id: "mock-ktp", type: "KTP", reviewStatus: "VALID" },
    { id: "mock-selfie", type: "SELFIE_KTP", reviewStatus: "VALID" },
  ],
});
let application = newApplication();
let documentId = 0;

export function resetMockApplication() {
  application = newApplication();
}

export function simulateApplicationDecision(status: "APPROVED" | "NEED_REVISION") {
  if (application.status !== "SUBMITTED") {
    throw new ApiError(409, "Pengajuan belum dikirim.", "INVALID_STATUS_TRANSITION");
  }
  application = {
    ...application,
    status,
    documents: application.documents?.map((doc) => status === "NEED_REVISION" && doc.type === "STORE_FRONT"
      ? { ...doc, reviewStatus: "INVALID", reviewNote: "Papan nama dan bagian depan toko belum terlihat. Ambil foto dari depan, di tempat terang." }
      : { ...doc, reviewStatus: "VALID" }),
  };
  return application;
}

function assertEditable() {
  if (application.status !== "DRAFT" && application.status !== "NEED_REVISION") {
    throw new ApiError(409, "Dokumen pengajuan terkunci.", "DOCUMENT_NOT_REVISABLE");
  }
}

const summarize = () => {
  // The prototype demo starts with fixture KYC. It collects these two business photos.
  const required = ["STORE_FRONT", "PRODUCT_PHOTO"] as const;
  const missing = required
    .filter((type) => !application.documents?.some((doc) => doc.type === type && doc.reviewStatus !== "INVALID"))
    .map((field) => ({ field, message: "Foto usaha wajib diunggah." }));
  return { complete: missing.length === 0, missing };
};

export const mockOnboarding: OnboardingService = {
  get: async () => application,
  save: async (_token, draft) => {
    if (application.status !== "DRAFT") {
      throw new ApiError(409, "Draft pengajuan terkunci.", "INVALID_STATUS_TRANSITION");
    }
    application = {
      ...application,
      owner: { ...application.owner, ...draft.owner },
      business: { ...application.business, ...draft.business },
      bankAccount: { ...application.bankAccount, ...draft.bankAccount },
    };
    return application;
  },
  summary: async () => summarize(),
  submit: async (_token, consent) => {
    if (application.status !== "DRAFT" && application.status !== "NEED_REVISION") {
      throw new ApiError(409, "Pengajuan sudah dikirim.", "INVALID_STATUS_TRANSITION");
    }
    if (!consent.agreeTerms || !consent.agreeDataPrivacy) {
      throw new ApiError(422, "Kedua persetujuan wajib diberikan.", "VALIDATION_ERROR");
    }
    if (!summarize().complete) {
      throw new ApiError(409, "Data pengajuan belum lengkap.", "APPLICATION_INCOMPLETE");
    }
    application = { ...application, status: "SUBMITTED", submittedAt: new Date().toISOString(), consents: consent };
    return application;
  },
  upload: async (_token, type, photo) => {
    assertEditable();
    documentMime(photo);
    const document = { id: `mock-document-${++documentId}`, type, reviewStatus: "PENDING" as const };
    application = { ...application, documents: [...(application.documents ?? []), document] };
    return document;
  },
  remove: async (_token, id) => {
    assertEditable();
    if (!application.documents?.some((doc) => doc.id === id)) {
      throw new ApiError(404, "Dokumen tidak ditemukan.", "NOT_FOUND");
    }
    application = { ...application, documents: application.documents.filter((doc) => doc.id !== id) };
  },
  categories: async () => CATEGORIES.map((category) => ({ ...category, code: category.mcc })),
  cities: async () => REGIONS.city.map((name) => ({ code: name, name, qrisLabel: name })),
};
