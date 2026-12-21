import { mockManualPaymentsToday } from "@/mocks/payments";
import { wibDay } from "@/lib/format";

import { useMock } from "./http";
import { orders } from "./orders";

export async function kasirSummary(cashier: boolean, outletId?: string) {
  const date = wibDay(new Date());
  const today = { count: 0, amount: 0 };
  const mine = cashier || useMock ? { count: 0, amount: 0 } : undefined;

  // TODO(BE): gunakan agregat Hari ini per outlet saat endpoint CASHIER tersedia.
  const filters = { outletId, status: "PAID", dateFrom: date, dateTo: date } as const;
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

  // Menunggu bayar: order QRIS berstatus PENDING hari ini. Memakai filter `status` + tanggal yang
  // sudah dikenal GET /pos/orders dan hanya membaca `meta.total` (tanpa memuat semua halaman).
  // Bila gagal, jumlahnya disembunyikan (undefined) tanpa menggagalkan ringkasan.
  const pending = await orders.list({ outletId, status: "PENDING", dateFrom: date, dateTo: date, page: 1 })
    .then((result) => result.meta.total).catch(() => undefined);

  if (useMock && mine) {
    for (const payment of mockManualPaymentsToday(date, outletId)) {
      today.count += 1;
      today.amount += payment.amount;
      mine.count += 1;
      mine.amount += payment.amount;
    }
  }

  return { today, mine, pending };
}
