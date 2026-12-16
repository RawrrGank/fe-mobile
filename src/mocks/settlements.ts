import { wibDay } from "@/lib/format";
import { ApiError } from "@/services/http";
import type { SettlementDetail, SettlementService } from "@/services/settlements";
import { OUTLETS, SETTLEMENT_ACCOUNT, SETTLEMENT_WINDOWS } from "./fixtures";
import { mockHomePayments } from "./payments";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const getMdr = (amount: number) => amount <= 500_000 ? 0 : Math.round(amount * 0.003);
const sources = { STATIC_QR: "STATIC_QRIS", DYNAMIC_MANUAL: "TERIMA_PEMBAYARAN", POS: "POS" } as const;

function snapshot(outletId: string, date: Date) {
  const now = date.getTime();
  const midnight = Date.parse(wibDay(date) + "T00:00:00+07:00");
  const payments = mockHomePayments()
    .filter((payment) => payment.status === "SUCCESS" && (outletId === "all" || payment.outletId === outletId))
    .map((payment) => ({ payment, paidAt: Date.parse(payment.paidAt ?? payment.createdAt) }))
    .sort((a, b) => b.paidAt - a.paidAt);

  const windows = Array.from({ length: 8 }, (_, day) =>
    SETTLEMENT_WINDOWS.map((hour) => midnight + (day - 6) * DAY + hour * HOUR)
  ).flat();
  const next = windows.findIndex((window) => window > now);
  const items: SettlementDetail[] = [];
  for (let index = next - 1; index >= 0; index -= 1) {
    const end = windows[index];
    const start = windows[index - 1] ?? end - 12 * HOUR;
    const matched = payments.filter(({ paidAt }) => paidAt > start && paidAt <= end);
    if (!matched.length) continue;
    const grossAmount = matched.reduce((sum, { payment }) => sum + payment.amount, 0);
    const mdrAmount = matched.reduce((sum, { payment }) => sum + getMdr(payment.amount), 0);
    items.push({
      id: `STL${end}`,
      status: "SUCCESS",
      createdAt: new Date(end).toISOString(),
      periodStart: new Date(start).toISOString(),
      periodEnd: new Date(end).toISOString(),
      accountNumberMasked: SETTLEMENT_ACCOUNT,
      accountHolderName: null,
      failureReason: null,
      transactionCount: matched.length,
      grossAmount,
      mdrAmount,
      netAmount: grossAmount - mdrAmount,
      payments: matched.map(({ payment, paidAt }) => ({
        paymentId: payment.id,
        source: sources[payment.source],
        amount: payment.amount,
        mdrAmount: getMdr(payment.amount),
        netAmount: payment.amount - getMdr(payment.amount),
        paidAt: new Date(paidAt).toISOString(),
        referenceNo: null,
      })),
    });
  }

  const pending = payments.filter(({ paidAt }) => paidAt > windows[next - 1] && paidAt <= now);
  return { items, pending, next: windows[next] };
}

export const mockSettlements: SettlementService = {
  outlets: OUTLETS,
  async list({ outletId, page = 1, size = 20, status, now = new Date() }) {
    const { items } = snapshot(outletId, now);
    const filtered = items.filter((item) => !status || item.status === status);
    return {
      data: filtered.slice((page - 1) * size, page * size),
      meta: { page, perPage: size, total: filtered.length, totalPages: Math.ceil(filtered.length / size) },
    };
  },
  async upcoming(outletId, now = new Date()) {
    const { items, pending, next } = snapshot(outletId, now);
    const pendingGross = pending.reduce((sum, { payment }) => sum + payment.amount, 0);
    const pendingMdr = pending.reduce((sum, { payment }) => sum + getMdr(payment.amount), 0);
    return {
      pendingCount: pending.length,
      pendingGross,
      pendingMdr,
      pendingNet: pendingGross - pendingMdr,
      scheduleWib: SETTLEMENT_WINDOWS.map((hour) => `${String(hour).padStart(2, "0")}:00`),
      nextSettlementAt: new Date(next).toISOString(),
      lastSettlementRunAt: items[0]?.createdAt ?? null,
      account: { accountNumberMasked: SETTLEMENT_ACCOUNT, holderName: "", status: "ACTIVE" },
    };
  },
  async detail(id, outletId) {
    const item = snapshot(outletId, new Date()).items.find((entry) => entry.id === id);
    if (!item) throw new ApiError(404, "Settlement tidak ditemukan.");
    return item;
  },
};
