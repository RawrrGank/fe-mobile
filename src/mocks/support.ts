import { ApiError } from "@/services/http";
import type { SupportService, TicketDetail } from "@/services/support";
import { wibDay } from "@/lib/format";
import { mockPayments } from "./payments";

const PAGE_SIZE = 20;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const tickets = new Map<string, TicketDetail>([["ticket-1", {
  id: "ticket-1", ticketNumber: "ADU-DEMO-0001", category: "APP", status: "WAITING_MERCHANT",
  description: "Suara notifikasi tidak keluar saat ada pembayaran masuk.",
  createdAt: hoursAgo(26), updatedAt: hoursAgo(3), payment: null,
  messages: [{ id: "message-1", author: "SUPPORT", body: "Apakah volume media di HP sudah dinaikkan? Beri tahu kami hasilnya.", createdAt: hoursAgo(3) }],
}]]);
/** requestId → id pengaduan, meniru idempotensi server. */
const requests = new Map<string, string>();

function find(id: string) {
  const ticket = tickets.get(id);
  if (!ticket) throw new ApiError(404, "Pengaduan tidak ditemukan.", "NOT_FOUND");
  return ticket;
}

export const mockSupport: SupportService = {
  async list({ page, paymentId }) {
    const items = [...tickets.values()]
      .filter((ticket) => !paymentId || ticket.payment?.id === paymentId)
      .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
    return {
      data: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(({ messages: _messages, ...ticket }) => ticket),
      meta: { totalPages: Math.ceil(items.length / PAGE_SIZE), total: items.length },
    };
  },
  detail: async (id) => ({ ...find(id) }),
  async create({ requestId, category, description, paymentId }) {
    const existing = requests.get(requestId);
    if (existing) return { ...find(existing) };
    const payment = paymentId ? await mockPayments.detail(paymentId) : null;
    const now = new Date().toISOString();
    const number = String(tickets.size + 1).padStart(4, "0");
    const ticket: TicketDetail = {
      id: `ticket-${tickets.size + 1}`, ticketNumber: `ADU-${wibDay(new Date()).replaceAll("-", "")}-${number}`,
      category, description, status: "OPEN", createdAt: now, updatedAt: now, messages: [],
      payment: payment && { id: payment.id, amount: payment.amount, referenceNo: payment.referenceNo ?? null },
    };
    tickets.set(ticket.id, ticket);
    requests.set(requestId, ticket.id);
    return { ...ticket };
  },
  async reply(id, { requestId, body }) {
    const ticket = find(id);
    if (requests.has(requestId)) return { ...ticket };
    if (ticket.status === "CLOSED") throw new ApiError(409, "Pengaduan sudah ditutup. Buat pengaduan baru.", "INVALID_STATE");
    const now = new Date().toISOString();
    const next: TicketDetail = {
      ...ticket, updatedAt: now, status: ticket.status === "OPEN" ? "OPEN" : "IN_PROGRESS",
      messages: [...ticket.messages, { id: `message-${requestId}`, author: "MERCHANT", body, createdAt: now }],
    };
    tickets.set(id, next);
    requests.set(requestId, id);
    return { ...next };
  },
};
