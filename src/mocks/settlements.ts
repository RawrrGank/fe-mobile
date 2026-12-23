import { wibDay } from "@/lib/format";
import { ApiError } from "@/services/http";
import type { SettlementDetail, SettlementService } from "@/services/settlements";
import type { Payment } from "@/types";

import { SETTLEMENT_WINDOWS } from "./fixtures";
import { getMockOutlet, mockOutletList, mockSettlementAccountAt, outletRef } from "./outlet-state";
import { mockHomePayments, mockPaymentRefundedAt } from "./payments";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const getMdr = (amount: number) => amount <= 500_000 ? 0 : Math.round(amount * 0.003);
const sources = { STATIC_QR: "STATIC_QRIS", DYNAMIC_MANUAL: "TERIMA_PEMBAYARAN", POS: "POS" } as const;

function totals(items: Payment[]) {
  const pendingGross = items.reduce((sum, item) => sum + item.amount, 0);
  const pendingMdr = items.reduce((sum, item) => sum + getMdr(item.amount), 0);
  return { pendingGross, pendingMdr, pendingNet: pendingGross - pendingMdr, pendingCount: items.length };
}

function snapshot(outletId: string | null | undefined, date: Date) {
  const now = date.getTime();
  const midnight = Date.parse(wibDay(date) + "T00:00:00+07:00");
  const payments = mockHomePayments().filter((payment) => payment.status === "SUCCESS" && Date.parse(payment.paidAt ?? payment.createdAt) <= now);
  const windows = Array.from({ length: 9 }, (_, day) =>
    SETTLEMENT_WINDOWS.map((hour) => midnight + (day - 7) * DAY + hour * HOUR)
  ).flat();
  const nextIndex = windows.findIndex((window) => window > now);
  const items: SettlementDetail[] = [];
  const selected = outletId && outletId !== "all" ? [getMockOutlet(outletId)] : mockOutletList();
  const pending: Payment[] = [];
  const byOutlet = selected.map((entry) => {
    const outlet = outletRef(entry);
    const queue = payments.filter((payment) => payment.outletId === outlet.id)
      .sort((a, b) => Date.parse(a.paidAt ?? a.createdAt) - Date.parse(b.paidAt ?? b.createdAt));
    let cursor = 0;
    let start = 0;
    for (let index = 1; index < nextIndex; index += 1) {
      const end = windows[index];
      while (cursor < queue.length && Date.parse(queue[cursor].paidAt ?? queue[cursor].createdAt) <= end) cursor += 1;
      if (cursor === start) continue;
      const batch = queue.slice(start, cursor).filter((payment) => {
        const refundedAt = mockPaymentRefundedAt(payment.id);
        return !refundedAt || Date.parse(refundedAt) > end;
      });
      if (!batch.length) { start = cursor; continue; }
      const amount = totals(batch);
      const account = mockSettlementAccountAt(outlet.id, end);
      const success = account?.status === "ACTIVE";
      items.push({
        id: `STL-${outlet.id}-${end}`,
        outlet,
        status: success ? "SUCCESS" : "FAILED",
        createdAt: new Date(end).toISOString(),
        periodStart: new Date(windows[index - 1]).toISOString(),
        periodEnd: new Date(end).toISOString(),
        accountNumberMasked: account?.accountNumberMasked ?? null,
        accountHolderName: account?.holderName ?? null,
        failureReason: success ? null : account ? "Rekening pencairan nonaktif." : "Rekening pencairan belum terhubung.",
        transactionCount: amount.pendingCount,
        grossAmount: amount.pendingGross,
        mdrAmount: amount.pendingMdr,
        netAmount: amount.pendingNet,
        payments: batch.map((payment) => ({
          paymentId: payment.id,
          source: sources[payment.source],
          amount: payment.amount,
          mdrAmount: getMdr(payment.amount),
          netAmount: payment.amount - getMdr(payment.amount),
          paidAt: payment.paidAt ?? payment.createdAt,
          referenceNo: null,
        })),
      });
      if (success) start = cursor;
    }
    const waiting = queue.slice(start).filter((payment) => {
      const refundedAt = mockPaymentRefundedAt(payment.id);
      return !refundedAt || Date.parse(refundedAt) > now;
    });
    pending.push(...waiting);
    return { outlet, ...totals(waiting), account: entry.settlementAccount };
  });
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items, pending, byOutlet, next: windows[nextIndex], last: windows[nextIndex - 1] };
}

export const mockSettlements: SettlementService = {
  async list({ outletId, page = 1, size = 20, status, dateFrom, dateTo, now = new Date() }) {
    const { items } = snapshot(outletId, now);
    const filtered = items.filter((item) => {
      const date = wibDay(new Date(item.createdAt));
      return (!status || item.status === status) && (!dateFrom || date >= dateFrom) && (!dateTo || date <= dateTo);
    });
    return {
      data: filtered.slice((page - 1) * size, page * size),
      meta: { page, perPage: size, total: filtered.length, totalPages: Math.ceil(filtered.length / size) },
    };
  },
  async upcoming(outletId, now = new Date()) {
    const { pending, byOutlet, next, last } = snapshot(outletId, now);
    return {
      ...totals(pending),
      byOutlet,
      scheduleWib: SETTLEMENT_WINDOWS.map((hour) => `${String(hour).padStart(2, "0")}:00`),
      nextSettlementAt: new Date(next).toISOString(),
      lastSettlementRunAt: new Date(last).toISOString(),
      account: outletId && outletId !== "all" ? byOutlet[0]?.account ?? null : getMockOutlet().settlementAccount,
    };
  },
  async detail(id) {
    const item = snapshot(null, new Date()).items.find((entry) => entry.id === id);
    if (!item) throw new ApiError(404, "Settlement tidak ditemukan.");
    return item;
  },
};
