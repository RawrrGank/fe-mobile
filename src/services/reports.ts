import type { OutletRef } from "@/types";
import { mockReports } from "@/mocks/pos";
import { withSession } from "@/store/session-store";
import { data, useMock } from "./http";

export type ProductSalesRow = { productId: string; name: string; outlet: OutletRef | null; quantity: number; total: number };
export type ProductSalesBreakdown = ProductSalesRow & { singleQuantity: number; bundleQuantity: number; cost: number | null };

export type SalesReport = {
  outlet: OutletRef | null;
  byOutlet: { outlet: OutletRef; netSales: number; transactionCount: number }[] | null;
  dateFrom?: string;
  dateTo?: string;
  grossSales?: number;
  discount?: number;
  netSales?: number;
  refundTotal?: number;
  transactionCount?: number;
  cashTotal?: number;
  qrisTotal?: number;
  externalQrisTotal?: number;
  topProducts?: { productId?: string; name?: string; quantity?: number; total?: number; bundleQuantity?: number }[];
  bundleSales?: ProductSalesRow[];
  productBreakdown?: ProductSalesBreakdown[];
  grossProfit?: number | null;
};
export type CashierSales = {
  outlet: OutletRef | null;
  cashierId?: string | null;
  cashierName?: string;
  netSales?: number;
  transactionCount?: number;
  cashTotal?: number;
  /** TODO(BE): total diskon dan jumlah transaksi berdiskon. Kosong berarti backend belum mengirimnya. */
  discountTotal?: number;
  discountCount?: number;
};

export type ReportService = {
  sales: (dateFrom: string, dateTo: string, outletId?: string | null) => Promise<SalesReport>;
  cashiers: (dateFrom: string, dateTo: string, outletId?: string | null) => Promise<CashierSales[]>;
};

const range = (dateFrom: string, dateTo: string, outletId?: string | null) => {
  const query = new URLSearchParams({ dateFrom, dateTo });
  if (outletId) query.set("outletId", outletId);
  return query.toString();
};

const real: ReportService = {
  sales: (dateFrom, dateTo, outletId) => withSession((token) => data(`/pos/reports/sales?${range(dateFrom, dateTo, outletId)}`, { token })),
  cashiers: (dateFrom, dateTo, outletId) => withSession((token) => data(`/pos/reports/cashiers?${range(dateFrom, dateTo, outletId)}`, { token })),
};

export const reports = useMock ? mockReports : real;
