/**
 * Data shapes used by the mobile screens.
 */

export type BusinessScale = "UMI" | "UKE" | "UME" | "UBE";
export type MonthlyTurnover = "UP_TO_5JT" | "5JT_TO_50JT" | "50JT_TO_167JT" | "167JT_TO_1250JT" | "1250JT_TO_4170JT";
export type BusinessType = "INDIVIDUAL" | "LEGAL_ENTITY";
export type SubmissionType = "QRIS" | "EDC";
export type BusinessDocumentType = "NPWP" | "NIB";
export type DocumentType = "KTP" | "SELFIE_KTP" | "STOREFRONT" | "PRODUCT_ACTIVITY" | BusinessDocumentType;

/** A photo picked on the phone. */
export type Photo = { uri: string; fileName: string; sizeBytes: number; mimeType?: string };

export type Address = {
  street: string;
  province: string;
  city: string;
  apiCityCode?: string;
  district: string;
  village: string;
  postalCode: string;
  location?: { lat: number; lng: number };
};

export type BusinessInfo = {
  businessName: string;
  displayNameQris?: string;
  monthlyTurnover?: MonthlyTurnover;
  yearEstablished: string;
  businessType: BusinessType;
  categoryMcc: string;
  apiCategoryCode?: string;
  categoryName?: string;
  referralCode: string;
};

export type ApplicationStatus = "draft" | "submitted" | "revision" | "approved";

export type RevisionNote = { type: DocumentType; title: string; note: string };

export type MerchantCategory = { mcc: string; name: string };

export type OutletRef = { id: string; code: string; name: string };
export type OutletStatus = "ACTIVE" | "INACTIVE";
export type SettlementAccount = {
  id: string;
  accountNumberMasked: string;
  holderName: string;
  status: OutletStatus;
};
export type Outlet = OutletRef & {
  displayNameQris: string;
  address: string;
  cityCode: string;
  cityName: string;
  nmid: string;
  status: OutletStatus;
  isPrimary: boolean;
  settlementAccount: SettlementAccount | null;
  cashierCount: number;
  createdAt: string;
};

export type PaymentSource = "STATIC_QR" | "DYNAMIC_MANUAL" | "POS";
export type PaymentStatus = "SUCCESS" | "EXPIRED" | "CANCELLED";

export type Payment = {
  id: string;
  outletId: string;
  outlet?: OutletRef | null;
  source: PaymentSource;
  status: PaymentStatus;
  amount: number;
  payer: { name: string; issuer: string } | null;
  paidAt?: string;
  createdAt: string;
};

export type Settlement = {
  outlet: OutletRef | null;
  id: string;
  status: "SUCCESS" | "FAILED";
  createdAt: string;
  periodStart: string;
  periodEnd: string;
  accountNumberMasked: string | null;
  accountHolderName: string | null;
  failureReason: string | null;
  transactionCount: number;
  grossAmount: number;
  mdrAmount: number;
  netAmount: number;
};
