import { mockManualPaymentsToday } from "@/mocks/payments";
import { wibDay } from "@/lib/format";

import { useMock } from "./http";
import { orders } from "./orders";

export async function kasirSummary(outletId?: string) {
  const date = wibDay(new Date());
  const today = { count: 0, amount: 0 };
  const byMethod = { CASH: { count: 0, amount: 0 }, QRIS: { count: 0, amount: 0 } };

  // TODO(BE): gunakan agregat Hari ini per outlet saat endpoint CASHIER tersedia.
  const filters = { outletId, status: "PAID", dateFrom: date, dateTo: date } as const;
  for (let page = 1; ; page += 1) {
    const result = await orders.list({ ...filters, page });
    for (const order of result.data) {
      today.count += 1;
      today.amount += order.netTotal;
      byMethod[order.method].count += 1;
      byMethod[order.method].amount += order.netTotal;
    }
    if (page >= result.meta.totalPages) break;
  }

  // Menunggu bayar: order QRIS berstatus PENDING hari ini. Memakai filter `status` + tanggal yang
  // sudah dikenal GET /pos/orders dan hanya membaca `meta.total` (tanpa memuat semua halaman).
  // Bila gagal, jumlahnya disembunyikan (undefined) tanpa menggagalkan ringkasan.
  const pending = await orders.list({ outletId, status: "PENDING", dateFrom: date, dateTo: date, page: 1 })
    .then((result) => result.meta.total).catch(() => undefined);

  if (useMock) {
    for (const payment of mockManualPaymentsToday(date, outletId)) {
      today.count += 1;
      today.amount += payment.amount;
      byMethod.QRIS.count += 1;
      byMethod.QRIS.amount += payment.amount;
    }
  }

  return { today, cash: byMethod.CASH, qris: byMethod.QRIS, pending };
}
