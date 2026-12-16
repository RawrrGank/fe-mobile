import { mockPayments } from "@/mocks/payments";
import { withSession } from "@/store/session-store";
import { data, http, useMock } from "./http";

export const DEFAULT_QRIS_LIMITS = { min: 1, max: 10_000_000 };

export type Status = "PENDING" | "SUCCESS" | "EXPIRED" | "CANCELLED" | "NEEDS_REVIEW";
export type Source = "STATIC_QRIS" | "TERIMA_PEMBAYARAN" | "POS";
export const sourceLabel: Record<Source, string> = {
  STATIC_QRIS: "QRIS Statis",
  TERIMA_PEMBAYARAN: "QRIS Dinamis",
  POS: "Kasir (POS)",
};
export const statusLabel: Record<Status, string> = {
  PENDING: "Menunggu pembayaran",
  SUCCESS: "Berhasil",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
  NEEDS_REVIEW: "Dalam pemeriksaan",
};

export type PaymentDetail = {
  id: string;
  source: Source;
  method: "QRIS" | "CASH";
  amount: number;
  status: Status;
  createdAt: string;
  completedAt?: string | null;
  settlementId?: string | null;
  orderId?: string | null;
  referenceNo?: string | null;
  partnerReferenceNo?: string | null;
  mdr?: { tariffPercent?: number; mdrAmount?: number; netAmount?: number };
};

type StaticQr = { qrString: string; merchantName?: string; nmid: string };
export type DynamicQr = {
  paymentId: string;
  qrString: string;
  amount: number;
  validityPeriod: string;
  status: Status;
};

type Query = { page: number; date?: string; dateFrom?: string; dateTo?: string; source?: Source; status?: Status };
export const PAGE_SIZE = 20;
type Page = { data: PaymentDetail[]; meta: { totalPages: number } };

export type PaymentService = {
  limits: () => Promise<{ min: number; max: number }>;
  staticQr: () => Promise<StaticQr>;
  create: (amount: number, note?: string) => Promise<DynamicQr>;
  cancel: (id: string) => Promise<PaymentDetail>;
  detail: (id: string) => Promise<PaymentDetail>;
  inquiry: (id: string) => Promise<{ status: Status }>;
  list: (query: Query) => Promise<Page>;
};

const paymentPath = (id: string) => `/payments/${encodeURIComponent(id)}`;

const real: PaymentService = {
  limits: () => withSession((token) => data("/reference/nominal-limits", { token })),
  staticQr: () => withSession((token) => data("/qris/static", { token })),
  create: (amount, note) => withSession((token) => data("/qris/dynamic", { method: "POST", body: { amount, note }, token })),
  cancel: (id) => withSession((token) => data(`${paymentPath(id)}/cancel`, { method: "POST", token })),
  detail: (id) => withSession((token) => data(paymentPath(id), { token })),
  inquiry: (id) => withSession((token) => data(`${paymentPath(id)}/inquiry`, { method: "POST", token })),
  list: ({ page, date, dateFrom = date, dateTo = date, source, status = "SUCCESS" }) => {
    const query = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE), status });
    if (dateFrom) query.set("dateFrom", dateFrom);
    if (dateTo) query.set("dateTo", dateTo);
    if (source) query.set("source", source);
    // TODO(BE): Verify newest-first ordering across pages in staging.
    return withSession((token) => http(`/payments?${query}`, { token }));
  },
};

export const payments = useMock ? mockPayments : real;
