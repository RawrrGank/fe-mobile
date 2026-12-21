import { mockAccount } from "@/mocks/account";
import { withSession } from "@/store/session-store";
import { data, useMock } from "./http";
import { outletQuery } from "./outlets";

export type MerchantProfile = {
  id: string;
  status: "ACTIVE" | "SUSPENDED";
  businessName: string;
  displayNameQris?: string;
  merchantCode?: string;
  mid?: string;
  nmid?: string;
  mcc?: string;
  bankAccountMasked?: string;
  accountHolderName?: string;
  city?: string;
  posActive?: boolean;
  createdAt?: string;
  activatedAt?: string | null;
};
export type DailyRevenue = { date?: string; total?: number; count?: number };
export type Revenue = {
  todayTotal?: number;
  todayCount?: number;
  last7DaysTotal?: number;
  last30DaysTotal?: number;
  transactionCount?: number;
  avgAmount?: number;
  daily?: DailyRevenue[];
};

export type AccountService = {
  merchant: () => Promise<MerchantProfile>;
  /** SUCCESS QRIS payments only (BC-40, ANL-05). */
  revenue: (outletId?: string | null) => Promise<Revenue>;
};

const real: AccountService = {
  merchant: () => withSession((token) => data("/merchant", { token })),
  // TODO(BE): konfirmasi panjang `daily` (7 atau 30 hari) dan batas hari WIB.
  revenue: (outletId) => withSession((token) => data(`/analytics/revenue${outletQuery(outletId)}`, { token })),
};

export const account = useMock ? mockAccount : real;
