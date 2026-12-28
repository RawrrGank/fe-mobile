import { mockAnalytics } from "@/mocks/analytics";
import { withSession } from "@/store/session-store";
import type { Revenue } from "./account";
import { binary, data, useMock } from "./http";

/** WIB date range (YYYY-MM-DD, inclusive). */
export type DateRange = { dateFrom: string; dateTo: string };
export type SourceAmount = { total: number; count: number };
export type SourceBreakdown = { staticQris: SourceAmount; receivePayment: SourceAmount; pos: SourceAmount };
export type BusyHours = DateRange & { hours: { hour: number; count: number }[] };
export type RecapFormat = "pdf" | "csv";
/** Isi berkas CSV rekap: satu berkas memuat satu tabel. PDF selalu memuat semuanya. */
export type RecapDataset = "uang-masuk" | "order-kasir" | "produk" | "paket";

export const RECAP_MIME: Record<RecapFormat, string> = { pdf: "application/pdf", csv: "text/csv" };

/**
 * Analitik uang masuk (ANL-01/02/03/04). Semua angka hanya QRIS SUCCESS; tunai tidak dihitung (POS-03).
 * `revenue.daily` mengikuti rentang, tetapi total today/7/30 di respons selalu relatif ke hari ini.
 */
export type AnalyticsService = {
  revenue: (range: DateRange, outletId?: string | null) => Promise<Revenue>;
  bySource: (range: DateRange, outletId?: string | null) => Promise<SourceBreakdown>;
  busyHours: (range: DateRange, outletId?: string | null) => Promise<BusyHours>;
  /** Rekap bulanan, `month` = YYYY-MM. `dataset` hanya untuk CSV (bawaan backend: uang-masuk). */
  exportRecap: (month: string, format: RecapFormat, outletId?: string | null, dataset?: RecapDataset) => Promise<Uint8Array>;
};

const query = (params: Record<string, string | null | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  return search.toString();
};

const real: AnalyticsService = {
  revenue: (range, outletId) => withSession((token) => data(`/analytics/revenue?${query({ ...range, outletId })}`, { token })),
  bySource: (range, outletId) => withSession((token) => data(`/analytics/by-source?${query({ ...range, outletId })}`, { token })),
  busyHours: (range, outletId) => withSession((token) => data(`/analytics/busy-hours?${query({ ...range, outletId })}`, { token })),
  exportRecap: (month, format, outletId, dataset) =>
    withSession((token) => binary(`/analytics/revenue/export?${query({ month, format, outletId, dataset })}`, token, RECAP_MIME[format])),
};

export const analytics = useMock ? mockAnalytics : real;
