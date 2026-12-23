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
  list: (query: { outletId?: string | null; page?: number; size?: number; status?: Settlement["status"]; dateFrom?: string; dateTo?: string; now?: Date }) => Promise<Page<Settlement>>;
  upcoming: (outletId?: string | null, now?: Date) => Promise<SettlementUpcoming>;
  detail: (id: string) => Promise<SettlementDetail>;
};

const realSettlements: SettlementService = {
  list: ({ outletId, page = 1, size = 20, status, dateFrom, dateTo }) => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    if (outletId && outletId !== "all") query.set("outletId", outletId);
    if (status) query.set("status", status);
    if (dateFrom) query.set("dateFrom", dateFrom);
    if (dateTo) query.set("dateTo", dateTo);
    return withSession((token) => http(`/settlements?${query}`, { token }));
  },
  upcoming: (outletId) => withSession((token) => data(`/settlements/upcoming${outletQuery(outletId)}`, { token })),
  detail: (id) => withSession((token) => data(`/settlements/${encodeURIComponent(id)}`, { token })),
};

export const settlements: SettlementService = useMock ? mockSettlements : realSettlements;

export async function settlementsForDay(outletId: string | null, date: string, now: Date) {
  const query = { outletId, dateFrom: date, dateTo: date, now };
  const first = await settlements.list({ ...query, page: 1, size: 100 });
  const items = [...first.data];
  for (let page = 2; page <= first.meta.totalPages; page++) {
    items.push(...(await settlements.list({ ...query, page, size: 100 })).data);
  }
  return items;
}
