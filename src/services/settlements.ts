import { mockSettlements } from "@/mocks/settlements";
import { withSession } from "@/store/session-store";
import type { Outlet, Settlement } from "@/types";
import { data, http, useMock } from "./http";
import type { Page } from "./pos";

type SettlementPayment = {
  paymentId: string;
  source: "STATIC_QRIS" | "TERIMA_PEMBAYARAN" | "POS";
  amount: number;
  mdrAmount: number;
  netAmount: number;
  referenceNo: string | null;
  paidAt: string | null;
};

export type SettlementDetail = Settlement & { payments: SettlementPayment[] };
export type SettlementUpcoming = {
  pendingCount: number;
  pendingGross: number;
  pendingMdr: number;
  pendingNet: number;
  scheduleWib: readonly string[];
  nextSettlementAt: string;
  lastSettlementRunAt: string | null;
  account: { accountNumberMasked: string; holderName: string; status: "ACTIVE" | "INACTIVE" } | null;
};
export type SettlementService = {
  outlets: readonly Outlet[];
  list: (query: { outletId: string; page?: number; size?: number; status?: Settlement["status"]; now?: Date }) => Promise<Page<Settlement>>;
  upcoming: (outletId: string, now?: Date) => Promise<SettlementUpcoming>;
  detail: (id: string, outletId: string) => Promise<SettlementDetail>;
};

const realSettlements: SettlementService = {
  outlets: [],
  list: ({ page = 1, size = 20, status }) => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (status) query.set("status", status);
    return withSession((token) => http(`/settlements?${query}`, { token }));
  },
  upcoming: () => withSession((token) => data("/settlements/upcoming", { token })),
  detail: (id) => withSession((token) => data(`/settlements/${encodeURIComponent(id)}`, { token })),
};

export const settlements: SettlementService = useMock ? mockSettlements : realSettlements;
