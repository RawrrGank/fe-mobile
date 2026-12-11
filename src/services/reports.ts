import { mockReports } from "@/mocks/pos";
import { withSession } from "@/store/session-store";
import { data, useMock } from "./http";

export type SalesReport = {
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
  cashierId?: string | null;
  cashierName?: string;
  netSales?: number;
  transactionCount?: number;
  cashTotal?: number;
};

export type ReportService = {
  sales: (dateFrom: string, dateTo: string) => Promise<SalesReport>;
  cashiers: (dateFrom: string, dateTo: string) => Promise<CashierSales[]>;
};

const range = (dateFrom: string, dateTo: string) => new URLSearchParams({ dateFrom, dateTo }).toString();

const real: ReportService = {
  sales: (dateFrom, dateTo) => withSession((token) => data(`/pos/reports/sales?${range(dateFrom, dateTo)}`, { token })),
  cashiers: (dateFrom, dateTo) => withSession((token) => data(`/pos/reports/cashiers?${range(dateFrom, dateTo)}`, { token })),
};

export const reports = useMock ? mockReports : real;
