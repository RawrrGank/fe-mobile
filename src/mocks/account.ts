import { wibDay } from "@/lib/format";
import type { AccountService, DailyRevenue } from "@/services/account";
import { OUTLETS } from "./fixtures";
import { mockSuccessPayments } from "./payments";
import { mockPosActive } from "./pos";

const DAY = 24 * 60 * 60 * 1000;

export const mockAccount: AccountService = {
  merchant: async () => ({
    id: "00000000-0000-4000-8000-0000000000aa",
    status: "ACTIVE",
    businessName: "Kopi Senja",
    displayNameQris: OUTLETS[0].name,
    merchantCode: "K7Q2",
    nmid: OUTLETS[0].nmid,
    mcc: "5814",
    bankAccountMasked: "••••8812",
    accountHolderName: "RINA LESTARI",
    city: "Jakarta Selatan",
    posActive: mockPosActive(),
    activatedAt: new Date(Date.now() - 6 * DAY).toISOString(),
  }),
  async revenue(outletId) {
    const now = Date.now();
    const paid = mockSuccessPayments().filter((item) => !outletId || item.outlet?.id === outletId);
    const paidDay = (item: typeof paid[number]) => wibDay(new Date(item.completedAt ?? item.createdAt));
    const total = (days: number) => {
      const from = wibDay(new Date(now - (days - 1) * DAY));
      return paid.filter((item) => paidDay(item) >= from).reduce((sum, item) => sum + item.amount, 0);
    };
    const daily: DailyRevenue[] = [];
    for (let offset = 29; offset >= 0; offset -= 1) {
      const date = wibDay(new Date(now - offset * DAY));
      const day = paid.filter((item) => paidDay(item) === date);
      daily.push({ date, total: day.reduce((sum, item) => sum + item.amount, 0), count: day.length });
    }
    const last30 = paid.filter((item) => paidDay(item) >= daily[0].date!);
    return {
      todayTotal: total(1),
      todayCount: daily.at(-1)?.count ?? 0,
      last7DaysTotal: total(7),
      last30DaysTotal: total(30),
      transactionCount: last30.length,
      avgAmount: last30.length ? Math.round(total(30) / last30.length) : 0,
      daily,
    };
  },
};
