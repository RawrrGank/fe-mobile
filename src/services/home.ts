import { wibDay } from "@/lib/format";
import { mockHome } from "@/mocks/home";
import type { Outlet, Payment } from "@/types";
import { data, http, useMock } from "./http";

export type HomeData = {
  payments: Payment[];
  outlets: Outlet[];
  unread: number;
  posActive: boolean;
};

type Page<T> = { data: T[]; meta: { total: number; totalPages: number } };
type PaymentItem = Pick<Payment, "id" | "amount" | "createdAt"> & {
  method?: "CASH" | "QRIS";
  source: "STATIC_QRIS" | "TERIMA_PEMBAYARAN" | "POS";
  status: Payment["status"] | "PENDING" | "NEEDS_REVIEW";
};

export type HomeService = { load: (now: Date, token?: string) => Promise<HomeData> };

const sources = { STATIC_QRIS: "STATIC_QR", TERIMA_PEMBAYARAN: "DYNAMIC_MANUAL", POS: "POS" } as const;

async function todayPayments(now: Date, token?: string) {
  const date = wibDay(now);
  const path = `/payments?dateFrom=${date}&dateTo=${date}&status=SUCCESS&size=100`;
  const first = await http<Page<PaymentItem>>(`${path}&page=1`, { token });
  const items = [...first.data];
  for (let page = 2; page <= first.meta.totalPages; page += 1) {
    items.push(...(await http<Page<PaymentItem>>(`${path}&page=${page}`, { token })).data);
  }
  return items;
}

const realHome: HomeService = {
  async load(now, token) {
    const [today, recent, notifications, pos] = await Promise.all([
      todayPayments(now, token),
      // TODO(BE): pastikan halaman pertama ditata dari transaksi terbaru.
      http<Page<PaymentItem>>("/payments?status=SUCCESS&size=5", { token }),
      http<Page<unknown>>("/notifications?unreadOnly=true&size=1", { token }),
      data<{ posActive: boolean }>("/pos/status", { token }),
    ]);

    const payments: Payment[] = [];
    for (const item of new Map([...today, ...recent.data].map((item) => [item.id, item])).values()) {
      if (item.status !== "SUCCESS" || item.method === "CASH") continue;
      payments.push({
        ...item,
        status: item.status,
        source: sources[item.source],
        outletId: "",
        payer: null,
      });
    }
    payments.sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));

    // TODO(BE): daftar/filter outlet, identitas pembayar dan settlement belum tersedia di kontrak mutasi.
    return { payments, outlets: [], unread: notifications.meta.total, posActive: pos.posActive };
  },
};

export const home = useMock ? mockHome : realHome;
