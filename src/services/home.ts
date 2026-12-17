import { mockHome } from "@/mocks/home";
import type { OutletRef, Payment } from "@/types";

import { data, http, useMock } from "./http";

export type HomeData = { payments: Payment[]; unread: number; posActive: boolean };
type Page<T> = { data: T[]; meta: { total: number } };
type PaymentItem = Pick<Payment, "id" | "amount" | "createdAt"> & {
  outlet: OutletRef | null;
  method?: "CASH" | "QRIS";
  source: "STATIC_QRIS" | "TERIMA_PEMBAYARAN" | "POS";
  status: Payment["status"] | "PENDING" | "NEEDS_REVIEW";
};

export type HomeService = { load: (outletId: string | null, token?: string) => Promise<HomeData> };
const sources = { STATIC_QRIS: "STATIC_QR", TERIMA_PEMBAYARAN: "DYNAMIC_MANUAL", POS: "POS" } as const;

const realHome: HomeService = {
  async load(outletId, token) {
    const query = new URLSearchParams({ status: "SUCCESS", size: "5" });
    if (outletId) query.set("outletId", outletId);
    const [recent, notifications, pos] = await Promise.all([
      http<Page<PaymentItem>>(`/payments?${query}`, { token }),
      http<Page<unknown>>("/notifications?unreadOnly=true&size=1", { token }),
      data<{ posActive: boolean }>("/pos/status", { token }),
    ]);
    const payments = recent.data.flatMap((item): Payment[] => item.status === "SUCCESS" && item.method !== "CASH"
      ? [{ ...item, status: item.status, source: sources[item.source], outletId: item.outlet?.id ?? "", payer: null }]
      : []);
    return { payments, unread: notifications.meta.total, posActive: pos.posActive };
  },
};

export const home: HomeService = useMock ? mockHome : realHome;
