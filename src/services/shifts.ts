import { mockShifts } from "@/mocks/shifts";
import { withMerchantWrite, withSession } from "@/store/session-store";
import type { OutletRef } from "@/types";
import { data, http, useMock } from "./http";
import type { Page } from "./pos";

/**
 * Shift kasir: modal awal, penjualan selama shift, lalu pencocokan uang di laci saat ditutup.
 * Backend belum menyediakannya, dan PRD menaruh kas laci per shift di luar cakupan, jadi mode real menunggu flag.
 * Kontrak yang diusulkan: docs/shift-kasir-handoff.md
 */
type Total = { count: number; amount: number };
export type Shift = {
  id: string;
  status: "OPEN" | "CLOSED";
  outlet: OutletRef;
  /** null = pemilik di Mode Kasir */
  cashierId: string | null;
  cashierName: string;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  cash: Total;
  qris: Total;
  /** refund tunai atas order kasir ini selama shift berjalan */
  cashRefund: Total;
  /** modal awal + penjualan tunai − refund tunai, dihitung server */
  expectedCash: number;
  /** order QRIS yang masih menunggu bayar */
  pendingCount: number;
  countedCash: number | null;
  /** uang dihitung − seharusnya */
  difference: number | null;
  note: string | null;
};

export type ShiftService = {
  /** Shift terbuka milik pengguna, atau null. Tanpa `outletId` untuk CASHIER. */
  current: (outletId?: string) => Promise<Shift | null>;
  open: (input: { requestId: string; outletId?: string; openingCash: number }) => Promise<Shift>;
  /** `expectedCash` = angka yang dilihat kasir; server menolak (409 SHIFT_TOTALS_CHANGED) bila sudah berubah. */
  close: (id: string, input: { requestId: string; countedCash: number; expectedCash: number; note?: string }) => Promise<Shift>;
  /** Shift yang sudah ditutup, terbaru dulu. CASHIER hanya melihat miliknya. */
  list: (query: { page: number; outletId?: string }) => Promise<Page<Shift>>;
  detail: (id: string) => Promise<Shift>;
};

export const shiftsEnabled = useMock || process.env.EXPO_PUBLIC_POS_SHIFTS_ENABLED === "true";
export const SHIFT_NOTE_MAX = 200;

const shiftPath = (id: string) => `/pos/shifts/${encodeURIComponent(id)}`;

const real: ShiftService = {
  // Backend mengirim `data: null` bila tidak ada shift terbuka.
  current: (outletId) => withSession((token) => data(`/pos/shifts/current${outletId ? `?${new URLSearchParams({ outletId })}` : ""}`, { token })),
  open: (body) => withMerchantWrite((token) => data("/pos/shifts", { method: "POST", body, token })),
  // `withSession`: laci tetap perlu dicocokkan walau merchant ditangguhkan di tengah shift.
  close: (id, body) => withSession((token) => data(`${shiftPath(id)}/close`, { method: "POST", body, token })),
  list: ({ page, outletId }) => {
    const query = new URLSearchParams({ page: String(page), size: "20", status: "CLOSED" });
    if (outletId) query.set("outletId", outletId);
    return withSession((token) => http(`/pos/shifts?${query}`, { token }));
  },
  detail: (id) => withSession((token) => data(shiftPath(id), { token })),
};

export const shifts: ShiftService = useMock ? mockShifts : real;
