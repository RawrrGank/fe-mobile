/**
 * Data shapes used by the mobile screens.
 */

export type BusinessScale = "UMI" | "UKE" | "UME" | "UBE";
export type BusinessType = "INDIVIDUAL" | "LEGAL_ENTITY";
export type SubmissionType = "QRIS" | "EDC";
export type DocumentType = "STOREFRONT" | "PRODUCT_ACTIVITY" | "SUPPORTING_DOC";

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
};

export type BusinessInfo = {
  businessName: string;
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

export type Outlet = { id: string; name: string; nmid: string };

export type PaymentSource = "STATIC_QR" | "DYNAMIC_MANUAL" | "POS";
export type PaymentStatus = "SUCCESS" | "EXPIRED" | "CANCELLED";

export type Payment = {
  id: string;
  outletId: string;
  source: PaymentSource;
  status: PaymentStatus;
  amount: number;
  payer: { name: string; issuer: string } | null;
  paidAt?: string;
  createdAt: string;
};

export type Settlement = {
  id: string;
  settledAt: string;
  periodFrom: string;
  periodTo: string;
  transactionCount: number;
  grossAmount: number;
  mdrAmount: number;
  netAmount: number;
};
