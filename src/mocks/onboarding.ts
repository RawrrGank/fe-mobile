import { REAPPLY_WAIT_MS } from "@/constants/onboarding";
import type { Application, OnboardingService } from "@/services/onboarding";
import { ApiError } from "@/services/http";
import { documentMime } from "@/services/upload";
import { CATEGORIES, DUMMY_ACCOUNT, REGIONS } from "./fixtures";

let applicationId = 0;
const newApplication = (): Application => ({
  id: `mock-application-${++applicationId}`,
  status: "DRAFT",
  documents: [
    { id: "mock-ktp", type: "KTP", reviewStatus: "VALID" },
    { id: "mock-selfie", type: "SELFIE_KTP", reviewStatus: "VALID" },
  ],
});
let application = newApplication();
let documentId = 0;
const files = new Map<string, string>();

export function resetMockApplication() {
  application = newApplication();
  files.clear();
}

export function simulateApplicationDecision(status: "APPROVED" | "NEED_REVISION" | "REJECTED", decidedAt = new Date().toISOString()) {
  if (application.status !== "SUBMITTED") {
    throw new ApiError(409, "Pengajuan belum dikirim.", "INVALID_STATUS_TRANSITION");
  }
  application = {
    ...application,
    status,
    decidedAt,
    statusHistory: [...(application.statusHistory ?? []), { status, at: decidedAt }],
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
  const required: NonNullable<Application["documents"]>[number]["type"][] = ["STORE_FRONT", "PRODUCT_PHOTO"];
  if (application.business?.npwp) required.push("NPWP");
  if (application.business?.nib) required.push("NIB");
  const missing = required
    .filter((type) => !application.documents?.some((doc) => doc.type === type && doc.reviewStatus !== "INVALID"))
    .map((field) => ({ field, message: `Dokumen ${field} wajib diunggah.` }));
  return { complete: missing.length === 0, missing };
};

export const mockOnboarding: OnboardingService = {
  checkBankAccount: async ({ accountNumber, phone }) => {
    if (accountNumber === "0000000000") return { status: "NOT_FOUND", phoneMatches: null, holderNameMasked: null };
    if (accountNumber === "0000000001") return { status: "ALREADY_LINKED", phoneMatches: null, holderNameMasked: null };
    if (accountNumber === "0000000002") return { status: "VALID", phoneMatches: null, holderNameMasked: "RI** LE*****" };
    const phoneMatches = phone === `0${DUMMY_ACCOUNT.registeredPhone}`;
    return { status: "VALID", phoneMatches, holderNameMasked: phoneMatches ? "RI** LE*****" : null };
  },
  get: async () => application,
  save: async (_token, draft) => {
    if (application.status === "REJECTED" && application.decidedAt &&
      Date.parse(application.decidedAt) + REAPPLY_WAIT_MS <= Date.now()) resetMockApplication();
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
    const at = new Date().toISOString();
    application = { ...application, status: "SUBMITTED", applicationNumber: "REG-DEMO-0001", submittedAt: at, consents: consent,
      statusHistory: [...(application.statusHistory ?? []), { status: "SUBMITTED", at }] };
    return application;
  },
  upload: async (_token, type, photo) => {
    assertEditable();
    documentMime(photo);
    const document = { id: `mock-document-${++documentId}`, type, fileName: photo.fileName, reviewStatus: "PENDING" as const };
    const previous = application.documents?.find((doc) => doc.type === type);
    if (previous) files.delete(previous.id);
    files.set(document.id, photo.uri);
    application = { ...application, documents: [...(application.documents ?? []).filter((doc) => doc.type !== type), document] };
    return document;
  },
  preview: async (_token, id) => {
    const url = files.get(id);
    if (!url) throw new ApiError(404, "Pratinjau berkas demo tidak tersedia.");
    return { url, expiresAt: new Date(Date.now() + 300_000).toISOString() };
  },
  remove: async (_token, id) => {
    assertEditable();
    if (!application.documents?.some((doc) => doc.id === id)) {
      throw new ApiError(404, "Dokumen tidak ditemukan.", "NOT_FOUND");
    }
    files.delete(id);
    application = { ...application, documents: application.documents.filter((doc) => doc.id !== id) };
  },
  categories: async () => CATEGORIES.map((category) => ({ ...category, code: category.mcc })),
  // Sama dengan seed backend (QR-08, berlaku 1 Okt 2026).
  mdrTariffs: async () => [
    { scale: "MIKRO", thresholdAmount: 500_000, belowRate: 0, aboveRate: 0.3, effectiveFrom: "2026-10-01" },
    { scale: "KECIL", thresholdAmount: 100_000, belowRate: 0, aboveRate: 0.7, effectiveFrom: "2026-10-01" },
    { scale: "MENENGAH", thresholdAmount: 100_000, belowRate: 0, aboveRate: 0.7, effectiveFrom: "2026-10-01" },
  ],
  cities: async () => REGIONS.city.map((name) => ({ code: name === "Jakarta Selatan" ? "3174" : name, name, qrisLabel: name })),
};
