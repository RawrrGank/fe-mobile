import { rupiah, wibDay } from "@/lib/format";
import type { DailyRevenue } from "@/services/account";
import type { AnalyticsService, DateRange, SourceAmount } from "@/services/analytics";
import { mockAccount } from "./account";
import { mockSuccessPayments } from "./payments";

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

/** Bytes for a demo recap: CSV text, or a one-page PDF with the same lines. */
function recapFile(lines: string[], format: "pdf" | "csv") {
  if (format === "csv") return new TextEncoder().encode(lines.join("\n"));
  const escape = (text: string) => text.replace(/[\\()]/g, (char) => `\\${char}`).replace(/[^\x20-\x7e]/g, "?");
  const stream = `BT /F1 11 Tf 48 790 Td 15 TL ${lines.map((line) => `(${escape(line.replaceAll(",", "  "))}) '`).join(" ")} ET`;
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
  async exportRecap(month, format, outletId) {
    const [year, mon] = month.split("-").map(Number);
    const last = new Date(Date.UTC(year, mon, 0)).toISOString().slice(0, 10);
    const range = { dateFrom: `${month}-01`, dateTo: last };
    const list = paid(range, outletId);
    const lines = [
      `Rekap uang masuk QRIS (demo),${month}`,
      `Total,${rupiah(amount(list).total)}`,
      `Transaksi,${list.length}`,
      "Tanggal,Total,Transaksi",
      ...days(range).map((date) => {
        const day = amount(list.filter((item) => wibDay(item.at) === date));
        return `${date},${day.total},${day.count}`;
      }),
    ];
    return recapFile(lines, format);
  },
};
