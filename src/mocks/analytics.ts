import { rupiah, wibDay } from "@/lib/format";
import type { DailyRevenue } from "@/services/account";
import type { AnalyticsService, DateRange, RecapDataset, SourceAmount } from "@/services/analytics";
import type { OutletRef } from "@/types";
import { mockAccount } from "./account";
import { mockSuccessPayments } from "./payments";
import { mockOrderRecap, mockReports } from "./pos";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/** QRIS SUCCESS payments in a WIB range; cash never reaches this list (POS-03). */
function paid({ dateFrom, dateTo }: DateRange, outletId?: string | null) {
  return mockSuccessPayments()
    .filter((item) => item.method !== "CASH" && (!outletId || item.outlet?.id === outletId))
    .map((item) => ({ ...item, at: new Date(item.completedAt ?? item.createdAt) }))
    .filter((item) => {
      const day = wibDay(item.at);
      return day >= dateFrom && day <= dateTo;
    });
}

const amount = (list: { amount: number }[]): SourceAmount => ({ total: list.reduce((sum, item) => sum + item.amount, 0), count: list.length });

function days({ dateFrom, dateTo }: DateRange) {
  const list: string[] = [];
  for (let time = Date.parse(`${dateFrom}T00:00:00Z`); time <= Date.parse(`${dateTo}T00:00:00Z`); time += DAY) {
    list.push(new Date(time).toISOString().slice(0, 10));
  }
  return list;
}

const SOURCES: Record<string, string> = { STATIC_QRIS: "QRIS Statis", TERIMA_PEMBAYARAN: "Terima Pembayaran", POS: "POS Kasir" };
type Cell = string | number | null | undefined;

/** Same format as the backend CSV: UTF-8 BOM, semicolons, one table with a header row. */
const csvFile = (rows: Cell[][]) => new TextEncoder().encode(`\uFEFF${rows.map((row) => row.map((cell) => {
  const text = String(cell ?? "");
  return /[";\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}).join(";")).join("\r\n")}\r\n`);

/** The backend's columns for each dataset. */
async function csvRows(dataset: RecapDataset, range: DateRange, list: ReturnType<typeof paid>, outletId?: string | null): Promise<Cell[][]> {
  const place = (outlet?: OutletRef | null) => [outlet?.code ?? "-", outlet?.name ?? "Tanpa outlet"];
  if (dataset === "uang-masuk") {
    const groups = new Map<string, typeof list>();
    for (const item of list) {
      const key = [wibDay(item.at), item.outlet?.code, item.source].join("|");
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [
      ["Tanggal", "Kode Outlet", "Nama Outlet", "Sumber", "Transaksi", "Uang Masuk (Rp)", "MDR (Rp)", "Dana Bersih (Rp)"],
      ...[...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, items]) => {
        const { total, count } = amount(items);
        const mdr = items.reduce((sum, item) => sum + (item.mdr?.mdrAmount ?? 0), 0);
        return [wibDay(items[0].at), ...place(items[0].outlet), SOURCES[items[0].source] ?? items[0].source, count, total, mdr, total - mdr];
      }),
    ];
  }
  if (dataset === "order-kasir") {
    return [
      ["Tanggal", "Kode Outlet", "Nama Outlet", "Metode", "Order Lunas", "Penjualan Kotor (Rp)", "Diskon (Rp)", "Penjualan Bersih (Rp)", "Order Refund", "Nilai Refund (Rp)"],
      ...mockOrderRecap(range.dateFrom, range.dateTo, outletId).map((row) => [
        row.date, ...place(row.outlet), row.method === "CASH" ? "Tunai" : "QRIS", row.count, row.gross, row.discount, row.net, row.refundCount, row.refundTotal,
      ]),
    ];
  }
  const sales = await mockReports.sales(range.dateFrom, range.dateTo, outletId ?? undefined);
  return dataset === "produk"
    ? [
        ["Kode Outlet", "Nama Outlet", "Produk", "Terjual Satuan", "Terjual Lewat Paket", "Total Terjual", "Pendapatan (Rp)", "HPP (Rp)"],
        ...(sales.productBreakdown ?? []).map((row) => [...place(row.outlet), row.name, row.singleQuantity, row.bundleQuantity, row.quantity, row.total, row.cost]),
      ]
    : [
        ["Kode Outlet", "Nama Outlet", "Paket", "Terjual", "Pendapatan (Rp)"],
        ...(sales.bundleSales ?? []).map((row) => [...place(row.outlet), row.name, row.quantity, row.total]),
      ];
}

/** Bytes for a one-page demo recap PDF. */
function pdfFile(lines: string[]) {
  const escape = (text: string) => text.replace(/[\\()]/g, (char) => `\\${char}`).replace(/[^\x20-\x7e]/g, "?");
  const stream = `BT /F1 11 Tf 48 790 Td 15 TL ${lines.map((line) => `(${escape(line)}) '`).join(" ")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(body);
}

export const mockAnalytics: AnalyticsService = {
  async revenue(range, outletId) {
    const list = paid(range, outletId);
    const daily: DailyRevenue[] = days(range).map((date) => {
      const day = list.filter((item) => wibDay(item.at) === date);
      return { date, ...amount(day) };
    });
    return { ...(await mockAccount.revenue(outletId)), daily };
  },
  async bySource(range, outletId) {
    const list = paid(range, outletId);
    return {
      staticQris: amount(list.filter((item) => item.source === "STATIC_QRIS")),
      receivePayment: amount(list.filter((item) => item.source === "TERIMA_PEMBAYARAN")),
      pos: amount(list.filter((item) => item.source === "POS")),
    };
  },
  async busyHours(range, outletId) {
    const list = paid(range, outletId);
    const hourOf = (at: Date) => new Date(at.getTime() + 7 * HOUR).getUTCHours();
    return { ...range, hours: Array.from({ length: 24 }, (_, hour) => ({ hour, count: list.filter((item) => hourOf(item.at) === hour).length })) };
  },
  async exportRecap(month, format, outletId, dataset = "uang-masuk") {
    const [year, mon] = month.split("-").map(Number);
    const last = new Date(Date.UTC(year, mon, 0)).toISOString().slice(0, 10);
    const range = { dateFrom: `${month}-01`, dateTo: last };
    const list = paid(range, outletId);
    if (format === "csv") return csvFile(await csvRows(dataset, range, list, outletId));
    return pdfFile([
      `Rekap uang masuk QRIS (demo)  ${month}`,
      `Total  ${rupiah(amount(list).total)}`,
      `Transaksi  ${list.length}`,
      "Tanggal  Total  Transaksi",
      ...days(range).map((date) => {
        const day = amount(list.filter((item) => wibDay(item.at) === date));
        return `${date}  ${day.total}  ${day.count}`;
      }),
    ]);
  },
};
