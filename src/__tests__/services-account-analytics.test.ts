import { wibDay } from "@/lib/format";
import { simulateMockPayment, simulateMockStaticPayment } from "@/mocks/payments";
import { account } from "@/services/account";
import { analytics, RECAP_MIME } from "@/services/analytics";
import { useMock } from "@/services/http";
import { orders } from "@/services/orders";
import { payments } from "@/services/payments";
import { pos } from "@/services/pos";

const DAY = 86_400_000;
const today = () => wibDay(new Date());
const daysAgo = (n: number) => wibDay(new Date(Date.now() - n * DAY));
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

beforeAll(() => {
  expect(useMock).toBe(true);
});
afterEach(() => jest.useRealTimers());

describe("account (mode mock)", () => {
  it("profil merchant dan status POS mengikuti modul POS", async () => {
    await expect(account.merchant()).resolves.toMatchObject({ status: "ACTIVE", businessName: "Kopi Senja", merchantCode: "K7Q2", mcc: "5814", posActive: false });
    await pos.activate();
    await expect(account.merchant()).resolves.toMatchObject({ posActive: true });
  });

  it("revenue: 30 hari WIB berurut naik berakhir hari ini; total konsisten dan tidak turun menurut jendela", async () => {
    const revenue = await account.revenue();
    expect(revenue.daily).toHaveLength(30);
    expect(revenue.daily!.at(-1)!.date).toBe(today());
    expect(revenue.daily![0].date).toBe(daysAgo(29));
    expect(revenue.todayTotal).toBe(revenue.daily!.at(-1)!.total);
    expect(revenue.last7DaysTotal!).toBeGreaterThanOrEqual(revenue.todayTotal!);
    expect(revenue.last30DaysTotal!).toBeGreaterThanOrEqual(revenue.last7DaysTotal!);
    expect(revenue.last30DaysTotal).toBe(revenue.daily!.reduce((sum, entry) => sum + entry.total!, 0));
    expect(revenue.avgAmount).toBe(revenue.transactionCount ? Math.round(revenue.last30DaysTotal! / revenue.transactionCount) : 0);
  });

  it("total per outlet menjumlah ke total semua outlet", async () => {
    const [all, o1, o2] = await Promise.all([account.revenue(), account.revenue("o1"), account.revenue("o2")]);
    expect(o1.last30DaysTotal! + o2.last30DaysTotal!).toBe(all.last30DaysTotal);
    expect(o1.transactionCount! + o2.transactionCount!).toBe(all.transactionCount);
  });

  it("hanya QRIS SUCCESS yang dihitung: tunai dan QRIS pending tidak menambah, QRIS sukses menambah (BC-40)", async () => {
    const item = await pos.createProduct({ categoryId: "cat-kopi", name: "Akun uji", sellPrice: 20_000, unit: "gelas", unlimitedStock: true });
    const before = await account.revenue("o1");
    await orders.checkoutCash({ items: [{ productId: item.id, quantity: 1 }], cashReceived: 20_000, outletId: "o1" });
    const qris = await orders.checkoutQris({ items: [{ productId: item.id, quantity: 1 }], outletId: "o1" });
    await payments.create(5_000, undefined, "o1"); // pending manual
    expect((await account.revenue("o1")).todayTotal).toBe(before.todayTotal);

    simulateMockPayment(qris.payment!.paymentId!);
    const after = await account.revenue("o1");
    expect(after.todayTotal! - before.todayTotal!).toBe(20_000);
    expect(after.todayCount! - before.todayCount!).toBe(1);
  });
});

describe("analytics (mode mock)", () => {
  const week = () => ({ dateFrom: daysAgo(6), dateTo: today() });

  it("konstanta MIME rekap", () => {
    expect(RECAP_MIME).toEqual({ pdf: "application/pdf", csv: "text/csv" });
  });

  it("revenue: satu entri per hari pada rentang (inklusif); total hari ini/7/30 tetap relatif ke hari ini", async () => {
    const result = await analytics.revenue(week());
    expect(result.daily!.map((entry) => entry.date)).toEqual(Array.from({ length: 7 }, (_, index) => daysAgo(6 - index)));

    const old = await analytics.revenue({ dateFrom: "2000-01-01", dateTo: "2000-01-03" });
    expect(old.daily).toEqual([
      { date: "2000-01-01", total: 0, count: 0 }, { date: "2000-01-02", total: 0, count: 0 }, { date: "2000-01-03", total: 0, count: 0 },
    ]);
    expect(old.todayTotal).toBe((await account.revenue()).todayTotal);
  });

  it("bySource memisahkan QRIS statis, terima pembayaran, dan POS; totalnya sama dengan jumlah harian", async () => {
    const range = week();
    const source = await analytics.bySource(range);
    const revenue = await analytics.revenue(range);
    const total = source.staticQris.total + source.receivePayment.total + source.pos.total;
    const count = source.staticQris.count + source.receivePayment.count + source.pos.count;
    expect(total).toBe(revenue.daily!.reduce((sum, entry) => sum + entry.total!, 0));
    expect(count).toBe(revenue.daily!.reduce((sum, entry) => sum + entry.count!, 0));

    const before = await analytics.bySource(range, "o1");
    simulateMockStaticPayment("o1", 9_000);
    const after = await analytics.bySource(range, "o1");
    expect(after.staticQris.total - before.staticQris.total).toBe(9_000);
    expect(after.pos).toEqual(before.pos);
    expect(after.receivePayment).toEqual(before.receivePayment);
  });

  it("pembayaran tunai POS tidak masuk analitik sumber POS (POS-03)", async () => {
    const item = await pos.createProduct({ categoryId: "cat-kopi", name: "Analitik tunai", sellPrice: 10_000, unit: "gelas", unlimitedStock: true });
    const before = await analytics.bySource(week(), "o1");
    await orders.checkoutCash({ items: [{ productId: item.id, quantity: 1 }], cashReceived: 10_000, outletId: "o1" });
    expect((await analytics.bySource(week(), "o1")).pos).toEqual(before.pos);
  });

  it("jam ramai memakai jam WIB (UTC+7), 24 slot", async () => {
    jest.useFakeTimers({ now: Date.parse("2026-11-10T03:30:00Z") }); // 10:30 WIB
    const range = { dateFrom: "2026-11-10", dateTo: "2026-11-10" };
    const before = await analytics.busyHours(range, "o2");
    simulateMockStaticPayment("o2", 11_000);
    const after = await analytics.busyHours(range, "o2");
    expect(after.hours).toHaveLength(24);
    expect(after.hours.map((entry) => entry.hour)).toEqual(Array.from({ length: 24 }, (_, hour) => hour));
    expect(after.hours[10].count - before.hours[10].count).toBe(1);
    expect(after.hours.reduce((sum, entry) => sum + entry.count, 0) - before.hours.reduce((sum, entry) => sum + entry.count, 0)).toBe(1);
    expect(after).toMatchObject(range);
  });

  it("pembayaran 00:30 WIB (masih hari sebelumnya di UTC) dihitung pada hari WIB, bukan hari UTC", async () => {
    jest.useFakeTimers({ now: Date.parse("2026-11-10T17:30:00Z") }); // 11 Nov 00:30 WIB
    const before = await analytics.bySource({ dateFrom: "2026-11-11", dateTo: "2026-11-11" }, "o2");
    const previousDay = await analytics.bySource({ dateFrom: "2026-11-10", dateTo: "2026-11-10" }, "o2");
    simulateMockStaticPayment("o2", 4_000);
    expect((await analytics.bySource({ dateFrom: "2026-11-11", dateTo: "2026-11-11" }, "o2")).staticQris.total - before.staticQris.total).toBe(4_000);
    expect((await analytics.bySource({ dateFrom: "2026-11-10", dateTo: "2026-11-10" }, "o2")).staticQris.total).toBe(previousDay.staticQris.total);
  });

  it("rekap CSV bulanan: satu tabel berpemisah titik koma, totalnya sama dengan rincian sumber", async () => {
    const month = today().slice(0, 7);
    const lines = text(await analytics.exportRecap(month, "csv")).trim().split("\r\n");
    expect(lines[0].replace("\uFEFF", "")).toBe("Tanggal;Kode Outlet;Nama Outlet;Sumber;Transaksi;Uang Masuk (Rp);MDR (Rp);Dana Bersih (Rp)");
    const rows = lines.slice(1).map((line) => line.split(";"));
    expect(rows.every((row) => row.length === 8 && row[0].startsWith(month))).toBe(true);
    const { staticQris, receivePayment, pos: cashier } = await analytics.bySource({ dateFrom: `${month}-01`, dateTo: today() });
    const sum = (index: number) => rows.reduce((total, row) => total + Number(row[index]), 0);
    expect(sum(4)).toBe(staticQris.count + receivePayment.count + cashier.count);
    expect(sum(5)).toBe(staticQris.total + receivePayment.total + cashier.total);
    expect(sum(5) - sum(6)).toBe(sum(7));
  });

  it.each([
    ["order-kasir", "Tanggal;Kode Outlet;Nama Outlet;Metode;"],
    ["produk", "Kode Outlet;Nama Outlet;Produk;"],
    ["paket", "Kode Outlet;Nama Outlet;Paket;"],
  ] as const)("rekap CSV %s memakai kolomnya sendiri", async (dataset, header) => {
    await pos.activate();
    const lines = text(await analytics.exportRecap(today().slice(0, 7), "csv", null, dataset)).trim().split("\r\n");
    expect(lines[0].replace("\uFEFF", "").startsWith(header)).toBe(true);
    expect(new Set(lines.map((line) => line.split(";").length)).size).toBe(1);
  });

  it("rekap PDF berupa dokumen PDF yang valid secara struktur dasar", async () => {
    const pdf = text(await analytics.exportRecap(today().slice(0, 7), "pdf", "o1"));
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdf).toContain("Rekap uang masuk QRIS");
  });

  it("jumlah transaksi rekap per outlet menjumlah ke rekap semua outlet", async () => {
    const month = today().slice(0, 7);
    const countOf = async (outletId?: string) =>
      text(await analytics.exportRecap(month, "csv", outletId)).trim().split("\r\n").slice(1).reduce((sum, line) => sum + Number(line.split(";")[4]), 0);
    expect((await countOf("o1")) + (await countOf("o2"))).toBe(await countOf());
  });
});
