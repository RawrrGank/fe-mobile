import { ApiError } from "@/services/http";
import type { Shift, ShiftService } from "@/services/shifts";
import { OUTLETS } from "./fixtures";
import { outletRef } from "./outlet-state";
import { mockShiftContext, mockShiftTotals } from "./pos";

const PAGE_SIZE = 20;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

/** Bagian yang disimpan; total shift terbuka dihitung ulang dari order. */
const list: Shift[] = [{
  id: "shift-1", status: "CLOSED", outlet: outletRef(OUTLETS[0]), cashierId: "csh-andi", cashierName: "Andi Pratama",
  openedAt: hoursAgo(33), closedAt: hoursAgo(25), openingCash: 200_000,
  cash: { count: 9, amount: 412_000 }, qris: { count: 14, amount: 655_000 }, cashRefund: { count: 0, amount: 0 },
  expectedCash: 612_000, pendingCount: 0, countedCash: 607_000, difference: -5_000, note: "Salah memberi kembalian.",
}];
/** requestId → id shift, meniru idempotensi server. */
const requests = new Map<string, string>();

const withTotals = (shift: Shift): Shift => {
  if (shift.status === "CLOSED") return { ...shift };
  const totals = mockShiftTotals(shift.outlet.id, shift.cashierId, shift.openedAt);
  return { ...shift, ...totals, expectedCash: shift.openingCash + totals.cash.amount - totals.cashRefund.amount };
};

function find(id: string) {
  const { actor } = mockShiftContext();
  const shift = list.find((item) => item.id === id);
  if (!shift || (actor.role === "CASHIER" && shift.cashierId !== actor.id)) throw new ApiError(404, "Shift tidak ditemukan.", "NOT_FOUND");
  return shift;
}

const requireCash = (field: string, value: number) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new ApiError(422, "Data yang dikirim tidak valid.", "VALIDATION_ERROR", [{ field, code: "INVALID", message: "Isi nominal yang benar." }]);
  }
};

export const mockShifts: ShiftService = {
  async current(outletId) {
    const { actor } = mockShiftContext();
    const shift = list.find((item) => item.status === "OPEN" && item.cashierId === actor.id && (!outletId || item.outlet.id === outletId));
    return shift ? withTotals(shift) : null;
  },
  async open({ requestId, outletId, openingCash }) {
    const { actor, outlet } = mockShiftContext(outletId, true);
    const replay = requests.get(requestId);
    if (replay) return withTotals(find(replay));
    requireCash("openingCash", openingCash);
    if (list.some((item) => item.status === "OPEN" && item.cashierId === actor.id && item.outlet.id === outlet!.id)) {
      throw new ApiError(409, "Masih ada shift yang terbuka.", "SHIFT_ALREADY_OPEN");
    }
    const zero = { count: 0, amount: 0 };
    const shift: Shift = {
      id: `shift-${list.length + 1}`, status: "OPEN", outlet: outlet!, cashierId: actor.id, cashierName: actor.name,
      openedAt: new Date().toISOString(), closedAt: null, openingCash, cash: zero, qris: zero, cashRefund: zero,
      expectedCash: openingCash, pendingCount: 0, countedCash: null, difference: null, note: null,
    };
    list.unshift(shift);
    requests.set(requestId, shift.id);
    return withTotals(shift);
  },
  async close(id, { requestId, countedCash, expectedCash, note }) {
    const shift = find(id);
    if (requests.has(requestId)) return withTotals(shift);
    const { actor } = mockShiftContext();
    if (shift.cashierId !== actor.id) throw new ApiError(403, "Hanya kasir pemilik shift yang bisa menutupnya.", "FORBIDDEN");
    if (shift.status === "CLOSED") throw new ApiError(409, "Shift sudah ditutup.", "INVALID_TRANSITION");
    requireCash("countedCash", countedCash);
    const totals = withTotals(shift);
    if (totals.expectedCash !== expectedCash) throw new ApiError(409, "Ada transaksi baru di shift ini.", "SHIFT_TOTALS_CHANGED");
    const difference = countedCash - expectedCash;
    if (difference && !note?.trim()) {
      throw new ApiError(422, "Data yang dikirim tidak valid.", "VALIDATION_ERROR", [{ field: "note", code: "REQUIRED", message: "Jelaskan selisihnya." }]);
    }
    Object.assign(shift, totals, { status: "CLOSED", closedAt: new Date().toISOString(), countedCash, difference, note: note?.trim() || null });
    requests.set(requestId, id);
    return { ...shift };
  },
  async list({ page, outletId }) {
    const { actor } = mockShiftContext();
    const items = list.filter((item) => item.status === "CLOSED"
      && (actor.role === "OWNER" || item.cashierId === actor.id) && (!outletId || item.outlet.id === outletId));
    return {
      data: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => ({ ...item })),
      meta: { page, perPage: PAGE_SIZE, total: items.length, totalPages: Math.ceil(items.length / PAGE_SIZE) },
    };
  },
  detail: async (id) => withTotals(find(id)),
};
