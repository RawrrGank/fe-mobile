import { mockSupport } from "@/mocks/support";
import { withSession } from "@/store/session-store";
import { data, http, useMock } from "./http";

/**
 * Pengaduan OWNER ke Merchant Care. Backend belum menyediakannya, jadi mode real menunggu flag.
 * Kontrak yang diusulkan: docs/bantuan-pengaduan-handoff.md
 */
export type TicketCategory = "PAYMENT_MISSING" | "AMOUNT_MISMATCH" | "DOUBLE_PAYMENT" | "REFUND" | "SETTLEMENT" | "APP" | "OTHER";
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_MERCHANT" | "RESOLVED" | "CLOSED";

export const ticketCategoryLabel: Record<TicketCategory, string> = {
  PAYMENT_MISSING: "Pembayaran tidak masuk",
  AMOUNT_MISMATCH: "Nominal tidak sesuai",
  DOUBLE_PAYMENT: "Dibayar dua kali",
  REFUND: "Pengembalian dana",
  SETTLEMENT: "Pencairan dana (settlement)",
  APP: "Akun dan aplikasi",
  OTHER: "Lainnya",
};
export const ticketStatusLabel: Record<TicketStatus, string> = {
  OPEN: "Terkirim",
  IN_PROGRESS: "Diproses",
  WAITING_MERCHANT: "Menunggu balasanmu",
  RESOLVED: "Selesai",
  CLOSED: "Ditutup",
};

export type Ticket = {
  id: string;
  ticketNumber: string;
  category: TicketCategory;
  status: TicketStatus;
  description: string;
  createdAt: string;
  updatedAt: string;
  payment: { id: string; amount: number; referenceNo: string | null } | null;
};
export type TicketMessage = { id: string; author: "MERCHANT" | "SUPPORT"; body: string; createdAt: string };
export type TicketDetail = Ticket & { messages: TicketMessage[] };
export type TicketInput = {
  /** kunci idempotensi: pengiriman ulang isi yang sama tidak membuat pengaduan kedua */
  requestId: string;
  category: TicketCategory;
  description: string;
  paymentId?: string;
};

export type SupportService = {
  list: (query: { page: number; paymentId?: string }) => Promise<{ data: Ticket[]; meta: { totalPages: number; total?: number } }>;
  detail: (id: string) => Promise<TicketDetail>;
  create: (input: TicketInput) => Promise<TicketDetail>;
  reply: (id: string, input: { requestId: string; body: string }) => Promise<TicketDetail>;
};

export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 1000;
export const supportTicketsEnabled = useMock || process.env.EXPO_PUBLIC_SUPPORT_TICKETS_ENABLED === "true";

const ticketPath = (id: string) => `/support/tickets/${encodeURIComponent(id)}`;

// `withSession`, bukan `withMerchantWrite`: merchant yang ditangguhkan justru perlu bisa mengadu.
const real: SupportService = {
  list: ({ page, paymentId }) => {
    const query = new URLSearchParams({ page: String(page), size: "20" });
    if (paymentId) query.set("paymentId", paymentId);
    return withSession((token) => http(`/support/tickets?${query}`, { token }));
  },
  detail: (id) => withSession((token) => data(ticketPath(id), { token })),
  create: (body) => withSession((token) => data("/support/tickets", { method: "POST", body, token })),
  reply: (id, body) => withSession((token) => data(`${ticketPath(id)}/messages`, { method: "POST", body, token })),
};

export const support: SupportService = useMock ? mockSupport : real;
