import type { OutletRef } from "@/types";
import { mockReports } from "@/mocks/pos";
import { withSession } from "@/store/session-store";
import { data, useMock } from "./http";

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
  topProducts?: { productId?: string; name?: string; quantity?: number; total?: number }[];
  grossProfit?: number | null;
};
export type CashierSales = {
  outlet: OutletRef | null;
  cashierId?: string | null;
  cashierName?: string;
  netSales?: number;
  transactionCount?: number;
  cashTotal?: number;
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
