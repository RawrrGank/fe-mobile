import { wibDay } from "@/lib/format";
import { simulateMockPayment, simulateMockStaticPayment } from "@/mocks/payments";
import { MOCK_OWNER, setMockActor } from "@/mocks/session";
import { auth } from "@/services/auth";
import { cashiers } from "@/services/cashiers";
import { ApiError, useMock } from "@/services/http";
import { orders } from "@/services/orders";
import { pos } from "@/services/pos";
import { reports } from "@/services/reports";

/** Laporan penjualan dan kasir pada mock POS: agregasi per periode dan refund pada tanggal refund. */
const failure = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { return error as ApiError; }
  throw new Error("promise tidak ditolak");
};
const DAY = 86_400_000;
const today = () => wibDay(new Date());
const daysAgo = (n: number) => wibDay(new Date(Date.now() - n * DAY));
let counter = 0;
async function product(price: number, cost?: number) {
  return pos.createProduct({ categoryId: "cat-kopi", name: `Lap ${++counter}`, sellPrice: price, costPrice: cost, unit: "gelas", unlimitedStock: true });
}
const buy = async (productId: string, quantity: number, extra: { discount?: { type: "NOMINAL" | "PERCENT"; value: number } } = {}) =>
  orders.checkoutCash({ items: [{ productId, quantity }], cashReceived: 10_000_000, discount: extra.discount, outletId: "o1" });
const day = (iso: string | null | undefined) => wibDay(new Date(iso!));

beforeAll(async () => {
  expect(useMock).toBe(true);
  await pos.activate();
});
afterEach(() => setMockActor(MOCK_OWNER));

describe("reports.sales", () => {
  it("menjumlahkan kotor, diskon, bersih, dan jumlah transaksi pada periode", async () => {
    const before = await reports.sales(today(), today(), "o1");
    const item = await product(10_000, 4_000);
    await buy(item.id, 3, { discount: { type: "NOMINAL", value: 5_000 } });
    await buy(item.id, 1);
    const after = await reports.sales(today(), today(), "o1");
    expect(after.grossSales! - before.grossSales!).toBe(40_000);
    expect(after.discount! - before.discount!).toBe(5_000);
    expect(after.netSales! - before.netSales!).toBe(35_000);
    expect(after.transactionCount! - before.transactionCount!).toBe(2);
    expect(after.cashTotal! - before.cashTotal!).toBe(35_000);
    expect(after.outlet).toMatchObject({ id: "o1" });
    expect(after.byOutlet).toBeNull();
    // identitas: bersih = kotor - diskon - refund
    expect(after.netSales).toBe(after.grossSales! - after.discount! - after.refundTotal!);
  });

  it("produk teratas diurutkan menurut jumlah (maks. 5) dan laba kotor memakai harga modal", async () => {
    const item = await product(10_000, 4_000);
    await buy(item.id, 50);
    const report = await reports.sales(today(), today(), "o1");
    expect(report.topProducts!.length).toBeLessThanOrEqual(5);
    expect(report.topProducts![0]).toMatchObject({ productId: item.id, quantity: 50, total: 500_000 });
    const quantities = report.topProducts!.map((entry) => entry.quantity!);
    expect(quantities).toEqual([...quantities].sort((a, b) => b - a));
    expect(report.grossProfit).toBeGreaterThanOrEqual(50 * 6_000);
  });

  it("tanpa filter outlet memuat rincian per outlet; dengan filter outlet byOutlet null", async () => {
    const all = await reports.sales(daysAgo(30), today());
    expect(all.outlet).toBeNull();
    expect(all.byOutlet!.map((entry) => entry.outlet.id).sort()).toEqual(["o1", "o2"]);
    expect(all.byOutlet!.reduce((sum, entry) => sum + entry.netSales, 0)).toBe(all.netSales);
    const o2 = await reports.sales(daysAgo(30), today(), "o2");
    expect(o2.byOutlet).toBeNull();
    expect(o2.transactionCount).toBeLessThanOrEqual(all.transactionCount!);
  });

  it("periode tanpa transaksi menghasilkan nol, bukan error", async () => {
    await expect(reports.sales("2000-01-01", "2000-01-31")).resolves.toMatchObject({
      grossSales: 0, discount: 0, netSales: 0, refundTotal: 0, transactionCount: 0, cashTotal: 0, qrisTotal: 0, topProducts: [], grossProfit: null,
    });
  });

  it("QRIS pending tidak dihitung; setelah dibayar masuk qrisTotal dan POS tidak dihitung sebagai QRIS eksternal", async () => {
    const item = await product(25_000);
    const before = await reports.sales(today(), today(), "o1");
    const order = await orders.checkoutQris({ items: [{ productId: item.id, quantity: 1 }], outletId: "o1" });
    const pending = await reports.sales(today(), today(), "o1");
    expect(pending.qrisTotal).toBe(before.qrisTotal);
    expect(pending.transactionCount).toBe(before.transactionCount);

    simulateMockPayment(order.payment!.paymentId!);
    const paid = await reports.sales(today(), today(), "o1");
    expect(paid.qrisTotal! - before.qrisTotal!).toBe(25_000);
    expect(paid.transactionCount! - before.transactionCount!).toBe(1);
    expect(paid.externalQrisTotal).toBe(before.externalQrisTotal);
  });

  it("QRIS non-POS (statis/terima pembayaran) masuk externalQrisTotal terpisah dari penjualan POS", async () => {
    const before = await reports.sales(today(), today(), "o1");
    simulateMockStaticPayment("o1", 12_345);
    const after = await reports.sales(today(), today(), "o1");
    expect(after.externalQrisTotal! - before.externalQrisTotal!).toBe(12_345);
    expect(after.netSales).toBe(before.netSales);
    expect(after.grossSales).toBe(before.grossSales);
  });

  it("hanya OWNER yang boleh melihat laporan (kasir 403)", async () => {
    await cashiersLogin();
    expect(await failure(reports.sales(today(), today()))).toMatchObject({ status: 403 });
    expect(await failure(reports.cashiers(today(), today()))).toMatchObject({ status: 403 });
  });
});

async function cashiersLogin() {
  const { cashier, initialPassword } = await cashiers.create(`Lap ${++counter}`, "o1");
  await auth.cashierLogin({ outletCode: "k7q2-01", username: cashier.username, password: initialPassword });
  return cashier;
}

describe("refund dicatat pada tanggal refund (POS-12)", () => {
  // Umur seed bisa bergeser sehari di zona waktu mesin lain, jadi cari yang berumur 4-6 hari.
  async function paidSeedOrder(ageDays: number) {
    for (let page = 1, pages = 1; page <= pages; page += 1) {
      const list = await orders.list({ page, status: "PAID", method: "CASH" });
      pages = list.meta.totalPages;
      const found = list.data.find((entry) => [ageDays, ageDays - 1, ageDays + 1].some((n) => day(entry.createdAt) === daysAgo(n)) && entry.cashierId === null);
      if (found) return orders.detail(found.id);
    }
    throw new Error("order seed tidak ditemukan");
  }

  it("refund hari ini atas order 5 hari lalu: periode order tidak berubah, periode hari ini berkurang", async () => {
    const original = await paidSeedOrder(5);
    const orderDay = day(original.completedAt);
    const outletId = original.outlet!.id;
    const orderPeriod = () => reports.sales(orderDay, orderDay, outletId);
    const todayPeriod = () => reports.sales(today(), today(), outletId);
    const [orderBefore, todayBefore] = [await orderPeriod(), await todayPeriod()];
    expect(orderBefore.transactionCount).toBeGreaterThan(0);

    await orders.refund(original.id, "Retur barang");

    const [orderAfter, todayAfter] = [await orderPeriod(), await todayPeriod()];
    // periode transaksi asal: penjualan tetap tercatat, tanpa refund
    expect(orderAfter.grossSales).toBe(orderBefore.grossSales);
    expect(orderAfter.refundTotal).toBe(orderBefore.refundTotal);
    expect(orderAfter.netSales).toBe(orderBefore.netSales);
    // periode refund: refund tercatat dan penjualan bersih berkurang, kotor tidak bertambah
    expect(todayAfter.refundTotal! - todayBefore.refundTotal!).toBe(original.netTotal);
    expect(todayAfter.netSales! - todayBefore.netSales!).toBe(-original.netTotal);
    expect(todayAfter.grossSales).toBe(todayBefore.grossSales);
    expect(todayAfter.cashTotal! - todayBefore.cashTotal!).toBe(-original.netTotal);

    // rentang yang mencakup keduanya: rekonsiliasi kotor - diskon - refund
    const both = await reports.sales(orderDay, today(), outletId);
    expect(both.netSales).toBe(both.grossSales! - both.discount! - both.refundTotal!);
    expect(both.refundTotal).toBeGreaterThanOrEqual(original.netTotal);
  });

  it("refund order hari ini pada periode yang sama: bersih kembali ke sebelum penjualan, jumlah transaksi tetap", async () => {
    const item = await product(30_000);
    const before = await reports.sales(today(), today(), "o1");
    const order = await buy(item.id, 2);
    await orders.refund(order.id, "Batal");
    const after = await reports.sales(today(), today(), "o1");
    expect(after.netSales).toBe(before.netSales);
    expect(after.grossSales! - before.grossSales!).toBe(60_000);
    expect(after.refundTotal! - before.refundTotal!).toBe(60_000);
    expect(after.transactionCount! - before.transactionCount!).toBe(1);
  });

  it("byOutlet ikut dikurangi refund", async () => {
    const item = await product(10_000);
    const order = await buy(item.id, 1);
    const before = (await reports.sales(today(), today())).byOutlet!.find((entry) => entry.outlet.id === "o1")!;
    await orders.refund(order.id, "Batal");
    const after = (await reports.sales(today(), today())).byOutlet!.find((entry) => entry.outlet.id === "o1")!;
    expect(after.netSales - before.netSales).toBe(-10_000);
  });
});

describe("reports.cashiers", () => {
  it("memisahkan baris pemilik dan kasir; refund mengurangi baris pemilik, bukan kasir asal", async () => {
    const item = await product(10_000);
    const cashier = await cashiersLogin();
    const sale = await orders.checkoutCash({ items: [{ productId: item.id, quantity: 2 }], cashReceived: 20_000 });
    expect(sale.cashierId).toBe(cashier.id);
    setMockActor(MOCK_OWNER);

    const rowOf = (rows: Awaited<ReturnType<typeof reports.cashiers>>, id: string | null) =>
      rows.find((entry) => entry.cashierId === id && entry.outlet?.id === "o1");
    const before = await reports.cashiers(today(), today(), "o1");
    expect(rowOf(before, cashier.id)).toMatchObject({ cashierName: cashier.name, netSales: 20_000, transactionCount: 1, cashTotal: 20_000 });

    await orders.refund(sale.id, "Batal");
    const after = await reports.cashiers(today(), today(), "o1");
    expect(rowOf(after, cashier.id)).toMatchObject({ netSales: 20_000, transactionCount: 1 });
    const ownerBefore = rowOf(before, null);
    const ownerAfter = rowOf(after, null)!;
    expect(ownerAfter.netSales).toBe((ownerBefore?.netSales ?? 0) - 20_000);
    expect(ownerAfter.cashTotal).toBe((ownerBefore?.cashTotal ?? 0) - 20_000);
  });

  it("filter outlet hanya memuat baris outlet itu", async () => {
    const rows = await reports.cashiers(daysAgo(30), today(), "o2");
    expect(rows.every((entry) => entry.outlet?.id === "o2")).toBe(true);
  });
});
