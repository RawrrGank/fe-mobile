import { mockManualPaymentsToday } from "@/mocks/payments";
import { wibDay } from "@/lib/format";

import { useMock } from "./http";
import { orders } from "./orders";

export async function kasirSummary(cashier: boolean) {
  const date = wibDay(new Date());
  const today = { count: 0, amount: 0 };
  const mine = cashier || useMock ? { count: 0, amount: 0 } : undefined;

  const filters = { status: "PAID", dateFrom: date, dateTo: date } as const;
  for (let page = 1; ; page += 1) {
    const result = await orders.list({ ...filters, page });
    for (const order of result.data) {
      today.count += 1;
      today.amount += order.netTotal;
      if (mine && order.method === "QRIS" && (cashier || order.cashierId === null)) {
        mine.count += 1;
        mine.amount += order.netTotal;
      }
    }
    if (page >= result.meta.totalPages) break;
  }

  if (useMock && mine) {
    for (const payment of mockManualPaymentsToday(date)) {
      today.count += 1;
      today.amount += payment.amount;
      mine.count += 1;
      mine.amount += payment.amount;
    }
  }

  return { today, mine };
}
