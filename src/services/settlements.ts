import { mockSettlements } from "@/mocks/settlements";
import { withSession } from "@/store/session-store";
import type { OutletRef, Settlement, SettlementAccount } from "@/types";
import { data, http, useMock } from "./http";
import { outletQuery } from "./outlets";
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
type SettlementTotals = { pendingCount: number; pendingGross: number; pendingMdr: number; pendingNet: number };
type Destination = Omit<SettlementAccount, "id">;
export type SettlementUpcoming = SettlementTotals & {
  scheduleWib: readonly string[];
  nextSettlementAt: string;
  lastSettlementRunAt: string | null;
  account: Destination | null;
  byOutlet: (SettlementTotals & { outlet: OutletRef; account: Destination | null })[];
};
export type SettlementService = {
  list: (query: { outletId?: string | null; page?: number; size?: number; status?: Settlement["status"]; now?: Date }) => Promise<Page<Settlement>>;
  upcoming: (outletId?: string | null, now?: Date) => Promise<SettlementUpcoming>;
  detail: (id: string) => Promise<SettlementDetail>;
};

const realSettlements: SettlementService = {
  list: ({ outletId, page = 1, size = 20, status }) => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (outletId && outletId !== "all") query.set("outletId", outletId);
    if (status) query.set("status", status);
    return withSession((token) => http(`/settlements?${query}`, { token }));
  },
  upcoming: (outletId) => withSession((token) => data(`/settlements/upcoming${outletQuery(outletId)}`, { token })),
  detail: (id) => withSession((token) => data(`/settlements/${encodeURIComponent(id)}`, { token })),
};

export const settlements: SettlementService = useMock ? mockSettlements : realSettlements;
