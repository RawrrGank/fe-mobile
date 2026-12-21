import { ApiError } from "@/services/http";
import type { AppNotification, NotificationService } from "@/services/notifications";
import type { Application } from "@/services/onboarding";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const approvedAt = minutesAgo(60 * 24 * 6);

export const mockApprovedApplication: Application = {
  id: "demo-approved-application",
  applicationNumber: "REG-DEMO-0001",
  status: "APPROVED",
  decidedAt: approvedAt,
  statusHistory: [
    { status: "SUBMITTED", at: minutesAgo(60 * 24 * 8) },
    { status: "IN_REVIEW", at: minutesAgo(60 * 24 * 7) },
    { status: "APPROVED", at: approvedAt },
  ],
};

const items: AppNotification[] = [
  {
    id: "ntf-4", type: "SETTLEMENT_SUCCESS", title: "Settlement QRIS",
    body: "Lihat ringkasan pencairan per outlet dan rekening tujuan.", read: false,
    link: "/settlements", createdAt: minutesAgo(60),
  },
  {
    id: "ntf-3",
    type: "PAYMENT_RECEIVED",
    title: "Pembayaran QRIS diterima",
    body: "Rp22.000 dari QRIS Statis.",
    read: false,
    link: "/payments/TRX0",
    createdAt: minutesAgo(9),
  },
  {
    id: "ntf-2",
    type: "PAYMENT_RECEIVED",
    title: "Pembayaran QRIS diterima",
    body: "Rp45.000 dari QRIS Dinamis.",
    read: false,
    link: "/payments/TRX1",
    createdAt: minutesAgo(50),
  },
  {
    id: "ntf-1",
    type: "APPLICATION_APPROVED",
    title: "Pengajuan merchant disetujui",
    body: "Selamat! QRIS kamu sudah aktif dan siap menerima pembayaran.",
    read: true,
    link: null,
    createdAt: approvedAt,
  },
];
let sequence = items.length;

export function pushMockNotification(item: Pick<AppNotification, "type" | "title" | "body" | "link">) {
  sequence += 1;
  items.unshift({ ...item, id: `ntf-${sequence}`, read: false, createdAt: new Date().toISOString() });
}

export const mockUnreadCount = () => items.filter((item) => !item.read).length;

export const mockNotifications: NotificationService = {
  async list({ page, unreadOnly }) {
    const size = 20;
    const list = items.filter((item) => !unreadOnly || !item.read);
    return {
      data: list.slice((page - 1) * size, page * size).map((item) => ({ ...item })),
      meta: { page, perPage: size, total: list.length, totalPages: Math.ceil(list.length / size) },
    };
  },
  async read(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item) throw new ApiError(404, "Notifikasi tidak ditemukan.", "NOT_FOUND");
    item.read = true;
    return { ...item };
  },
  async readAll() {
    const unread = items.filter((item) => !item.read);
    for (const item of unread) item.read = true;
    return { updated: unread.length };
  },
};
