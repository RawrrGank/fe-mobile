import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { createSecureStorage } from "@/lib/secure-storage";
import { resetMockApplication } from "@/mocks/onboarding";
import type { Application } from "@/services/onboarding";
import { useMock } from "@/services/http";
import { showBanner } from "@/store/in-app-banner-store";
import type {
  Address,
  ApplicationStatus,
  BusinessDocumentType,
  BusinessInfo,
  BusinessScale,
  DocumentType,
  Photo,
  RevisionNote,
  SubmissionType,
} from "@/types";

/**
 * Everything the user fills in during registration (steps 1–10), kept in memory.
 * The summary page ("Periksa lagi data kamu") reads from here.
 * Field kontrak tersimpan di application; pilihan prototipe tanpa mapping tetap lokal.
 */
type OnboardingState = {
  // step 1
  accountNumber: string;
  holderNameMasked: string | null;
  bankAccountChecked: boolean;
  phone: string; // digits after +62
  phoneUpdatedDigitally: boolean;
  ktp: { nik: string; name: string } | null;
  ktpPhoto: Photo | null;
  // steps 2–4
  email: string;
  passwordSet: boolean;
  registrationVerified: boolean;
  // steps 5–8
  submissionType: SubmissionType | null;
  businessScale: BusinessScale | null;
  businessInfo: BusinessInfo | null;
  useKtpAddress: boolean;
  address: Address | null;
  // step 9
  ownerDetails: { nik: string; address: string } | null;
  photos: Partial<Record<DocumentType | "SUPPORTING_DOC", Photo>>;
  documentNumbers: Partial<Record<BusinessDocumentType, string>>;
  application: Application | null;
  // after submit
  status: ApplicationStatus;
  submittedAt: string | null;
  revisionNotes: RevisionNote[];
  /** user tapped "Ubah" on the summary → go back there after saving */
  returnToReview: boolean;

  set: (p: Partial<Omit<OnboardingState, "set" | "reset">>) => void;
  reset: (draft?: Application) => void;
};

const initial = {
  accountNumber: "",
  holderNameMasked: null,
  bankAccountChecked: false,
  phone: "",
  phoneUpdatedDigitally: false,
  ktp: null,
  ktpPhoto: null,
  email: "",
  passwordSet: false,
  registrationVerified: false,
  submissionType: null,
  businessScale: null,
  businessInfo: null,
  useKtpAddress: false,
  address: null,
  ownerDetails: null,
  photos: {},
  documentNumbers: {},
  application: null,
  status: "draft" as ApplicationStatus,
  submittedAt: null,
  revisionNotes: [],
  returnToReview: false,
};

/**
 * Draf pendaftaran berisi data identitas (NIK, telepon, email), jadi disimpan di SecureStore, bukan AsyncStorage.
 * Foto, status, dan data dari server tidak disimpan; logout menghapusnya lewat `clearSecureData()`.
 */
export const useOnboarding = create<OnboardingState>()(persist(immer((set) => ({
  ...initial,
  set: (p) => set(p),
  reset: (draft) => {
    if (useMock && !draft) resetMockApplication();
    set({ ...initial, application: draft ?? null });
  },
})), {
  name: "onboarding-draft",
  version: 1,
  storage: createSecureStorage("onboarding-draft", () => {
    showBanner({ title: "Draf belum tersimpan", message: "Selesaikan pendaftaran sebelum menutup aplikasi.", tone: "warning" });
  }),
  partialize: ({
    accountNumber, holderNameMasked, phone, ktp, email, submissionType, businessScale,
    businessInfo, useKtpAddress, address, ownerDetails, documentNumbers,
  }) => ({
    accountNumber, holderNameMasked, phone, ktp, email, submissionType, businessScale,
    businessInfo, useKtpAddress, address, ownerDetails, documentNumbers,
  }),
}));

/** Kosongkan draf di memori (dan versi tersimpan lewat persist) tanpa menyentuh mock aplikasi. Dipakai saat logout. */
export const clearOnboardingDraft = () => useOnboarding.setState({ ...initial });

/** Category picked on /onboarding/category, read by step 7. */
type CategoryChoice = { code: string; mcc: string; name: string };
export const useCategoryPick = create<{ category: CategoryChoice | null; pick: (category: CategoryChoice | null) => void }>((set) => ({
  category: null,
  pick: (category) => set({ category }),
}));
