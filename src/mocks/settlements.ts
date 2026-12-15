import { wibDay } from "@/lib/format";
import type { SettlementDetail, SettlementService } from "@/services/settlements";
import { OUTLETS, SETTLEMENT_ACCOUNT, SETTLEMENT_WINDOWS } from "./fixtures";
import { mockHomePayments } from "./payments";

const DAY = 86_400_000;
const HOUR = 3_600_000;

export const mockSettlements: SettlementService = {
  async list(outletId, date = new Date()) {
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
      const matched = payments.filter(({ paidAt }) => paidAt >= start && paidAt < end);
      if (!matched.length) continue;
      const grossAmount = matched.reduce((sum, { payment }) => sum + payment.amount, 0);
      const mdrAmount = matched.reduce((sum, { payment }) =>
        sum + (payment.amount <= 500_000 ? 0 : Math.round(payment.amount * 0.003)), 0);
      items.push({
        id: `STL${end}`,
        settledAt: new Date(end).toISOString(),
        periodFrom: new Date(matched[matched.length - 1].paidAt).toISOString(),
        periodTo: new Date(end - 1).toISOString(),
        transactionCount: matched.length,
        grossAmount,
        mdrAmount,
        netAmount: grossAmount - mdrAmount,
        payments: matched.map(({ payment }) => payment),
      });
    }

    const pending = payments.filter(({ paidAt }) => paidAt >= windows[next - 1] && paidAt <= now);
    return {
      items,
      outlets: OUTLETS,
      accountMasked: SETTLEMENT_ACCOUNT,
      hours: SETTLEMENT_WINDOWS,
      next: windows[next],
      pendingCount: pending.length,
      pendingAmount: pending.reduce((sum, { payment }) => sum + payment.amount, 0),
    };
  },
};
