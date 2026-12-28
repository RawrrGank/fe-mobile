import { wibDay } from "@/lib/format";
import { simulateMockPayment, simulateMockStaticPayment } from "@/mocks/payments";
import { MOCK_OWNER, setMockActor } from "@/mocks/session";
import { ApiError, useMock } from "@/services/http";
import { orders } from "@/services/orders";
import { DEFAULT_QRIS_LIMITS, PAGE_SIZE, payments, sourceLabel, statusLabel } from "@/services/payments";
import { pos } from "@/services/pos";
import { settlements, settlementsForDay } from "@/services/settlements";

const failure = async (promise: Promise<unknown>) => {
  try { await promise; } catch (error) { return error as ApiError | Error; }
  throw new Error("promise tidak ditolak");
};
const today = () => wibDay(new Date());

beforeAll(() => {
  expect(useMock).toBe(true);
});
afterEach(() => {
  jest.useRealTimers();
  setMockActor(MOCK_OWNER);
});

describe("payments (mode mock)", () => {
  it("label sumber dan status serta batas nominal bawaan", () => {
    expect(sourceLabel).toEqual({ STATIC_QRIS: "QRIS Statis", TERIMA_PEMBAYARAN: "Terima Pembayaran", POS: "Kasir (POS)" });
    expect(statusLabel.NEEDS_REVIEW).toBe("Dalam pemeriksaan");
    expect(DEFAULT_QRIS_LIMITS).toEqual({ min: 1, max: 10_000_000 });
    expect(PAGE_SIZE).toBe(20);
  });

  it("limits memuat batas umum dan batas CPM", async () => {
    await expect(payments.limits()).resolves.toEqual({ min: 1, max: 10_000_000, cpmMax: 5_000_000 });
  });

  it("kasir CPM memakai outlet sesi dan mutasi menyimpan status gagal tanpa QR merchant", async () => {
    setMockActor({ id: "kasir-cpm", name: "Kasir", role: "CASHIER", outletId: "o1" });
    const failed = await payments.createCpm({ amount: 25_000, qrContent: "DEMO-CPM-FAILED", outletId: "o2" });
    expect(failed).toMatchObject({ qrMode: "CPM", status: "FAILED", outlet: { id: "o1" } });
    expect(failed.qrString).toBeUndefined();
    expect((await payments.list({ page: 1, status: "FAILED" })).data).toContainEqual(failed);
  });

  it("QR statis memuat NMID, nama tampilan, dan outlet; outlet tidak dikenal -> 404", async () => {
    await expect(payments.staticQr("o1")).resolves.toMatchObject({ nmid: "ID1026034471823", displayNameQris: "KOPI SENJA TEBET", outlet: { id: "o1" }, qrString: expect.any(String) });
    await expect(payments.staticQr(null)).resolves.toMatchObject({ outlet: { id: "o1" } });
    expect(await failure(payments.staticQr("tidak-ada"))).toMatchObject({ status: 404, code: "OUTLET_NOT_FOUND" });
  });

  it.each([[0], [-5], [10_000_001], [1.5], [Number.NaN]])("nominal %p ditolak 422", async (amount) => {
    expect(await failure(payments.create(amount))).toMatchObject({ status: 422 });
  });

  it.each([[1], [10_000_000]])("nominal batas %p diterima", async (amount) => {
    await expect(payments.create(amount, undefined, "o1")).resolves.toMatchObject({ amount, status: "PENDING" });
  });

  it("QR dinamis berlaku 15 menit lalu kedaluwarsa pada detail dan inquiry", async () => {
    jest.useFakeTimers({ now: Date.now() });
    const created = await payments.create(25_000, "meja 1", "o1");
    expect(created).toMatchObject({ status: "PENDING", outlet: { id: "o1" }, qrString: expect.stringContaining(created.paymentId) });
    expect(Date.parse(created.validityPeriod) - Date.now()).toBe(15 * 60_000);
    await expect(payments.inquiry(created.paymentId)).resolves.toEqual({ status: "PENDING" });

    jest.setSystemTime(Date.now() + 15 * 60_000);
    await expect(payments.inquiry(created.paymentId)).resolves.toEqual({ status: "EXPIRED" });
    expect(await failure(payments.cancel(created.paymentId))).toMatchObject({ message: "Pembayaran sudah tidak bisa dibatalkan." });
  });

  it("catatan tetap ada di detail setelah lunas (S23)", async () => {
    const created = await payments.create(10_000, "meja 1", "o1");
    simulateMockPayment(created.paymentId);
    await expect(payments.detail(created.paymentId)).resolves.toMatchObject({ status: "SUCCESS", note: "meja 1" });
  });

  it("batal mengubah PENDING menjadi CANCELLED dan tidak bisa dua kali", async () => {
    const created = await payments.create(10_000, undefined, "o1");
    await expect(payments.cancel(created.paymentId)).resolves.toMatchObject({ id: created.paymentId, status: "CANCELLED" });
    expect(await failure(payments.cancel(created.paymentId))).toBeInstanceOf(Error);
  });

  it("callback sukses mengubah status dan mengisi MDR: 0% sampai Rp500.000, 0,3% di atasnya", async () => {
    const small = await payments.create(500_000, undefined, "o1");
    simulateMockPayment(small.paymentId);
    await expect(payments.detail(small.paymentId)).resolves.toMatchObject({ status: "SUCCESS", mdr: { tariffPercent: 0, mdrAmount: 0, netAmount: 500_000 } });

    const large = await payments.create(500_001, undefined, "o1");
    simulateMockPayment(large.paymentId);
    const detail = await payments.detail(large.paymentId);
    expect(detail.mdr).toMatchObject({ tariffPercent: 0.3, mdrAmount: 1_500, netAmount: 498_501 });
    expect(detail.completedAt).toBeTruthy();
  });

  it("pembayaran yang sudah SUCCESS tidak bisa dibatalkan; detail tidak dikenal melempar error", async () => {
    const created = await payments.create(12_000, undefined, "o1");
    simulateMockPayment(created.paymentId);
    expect(await failure(payments.cancel(created.paymentId))).toBeInstanceOf(Error);
    expect(await failure(payments.detail("tidak-ada"))).toMatchObject({ message: "Transaksi tidak ditemukan." });
  });

  it("detail transaksi dari 'perangkat lain' bisa NEEDS_REVIEW atau CANCELLED", async () => {
    await expect(payments.detail("other-review")).resolves.toMatchObject({ status: "NEEDS_REVIEW" });
    await expect(payments.detail("other-cancelled")).resolves.toMatchObject({ status: "CANCELLED" });
  });

  it("list bawaan hanya SUCCESS QRIS, terbaru dulu, 20 per halaman, dan meta totalPages", async () => {
    const first = await payments.list({ page: 1 });
    expect(first.data.length).toBeLessThanOrEqual(PAGE_SIZE);
    expect(first.data.every((item) => item.status === "SUCCESS" && item.method === "QRIS")).toBe(true);
    for (let index = 1; index < first.data.length; index += 1) {
      expect(Date.parse(first.data[index - 1].createdAt)).toBeGreaterThanOrEqual(Date.parse(first.data[index].createdAt));
    }
    expect(first.meta.totalPages).toBeGreaterThanOrEqual(1);
    await expect(payments.list({ page: first.meta.totalPages + 1 })).resolves.toMatchObject({ data: [] });
  });

  it("list memfilter status, sumber, outlet, dan tanggal WIB (date = dateFrom = dateTo)", async () => {
    const created = await payments.create(33_000, undefined, "o2");
    const pending = await payments.list({ page: 1, status: "PENDING", outletId: "o2" });
    expect(pending.data.map((item) => item.id)).toContain(created.paymentId);
    expect((await payments.list({ page: 1, status: "PENDING", outletId: "o1" })).data.map((item) => item.id)).not.toContain(created.paymentId);

    const onlyStatic = await payments.list({ page: 1, source: "STATIC_QRIS" });
    expect(onlyStatic.data.every((item) => item.source === "STATIC_QRIS")).toBe(true);

    const day = today();
    const todays = await payments.list({ page: 1, date: day });
    expect(todays.data.every((item) => wibDay(new Date(item.createdAt)) === day)).toBe(true);
    expect((await payments.list({ page: 1, dateFrom: "2000-01-01", dateTo: "2000-01-01" })).data).toEqual([]);
  });

  it("QRIS statis yang masuk muncul sebagai SUCCESS dengan sumber STATIC_QRIS", async () => {
    simulateMockStaticPayment("o1", 77_000);
    const list = await payments.list({ page: 1, source: "STATIC_QRIS", outletId: "o1" });
    expect(list.data[0]).toMatchObject({ amount: 77_000, source: "STATIC_QRIS", status: "SUCCESS" });
  });
});

describe("settlements (mode mock)", () => {
  const now = new Date();

  it("jadwal pencairan WIB, waktu berikutnya di masa depan dan terakhir di masa lalu", async () => {
    const upcoming = await settlements.upcoming(null, now);
    expect(upcoming.scheduleWib).toEqual(["08:00", "11:00", "14:00", "17:00", "20:00"]);
    expect(Date.parse(upcoming.nextSettlementAt)).toBeGreaterThan(now.getTime());
    expect(Date.parse(upcoming.lastSettlementRunAt!)).toBeLessThanOrEqual(now.getTime());
  });

  it("rekonsiliasi: net = kotor - MDR dan total per outlet = total keseluruhan", async () => {
    const upcoming = await settlements.upcoming("all", now);
    expect(upcoming.pendingNet).toBe(upcoming.pendingGross - upcoming.pendingMdr);
    expect(upcoming.byOutlet.reduce((sum, entry) => sum + entry.pendingGross, 0)).toBe(upcoming.pendingGross);
    expect(upcoming.byOutlet.reduce((sum, entry) => sum + entry.pendingCount, 0)).toBe(upcoming.pendingCount);
    for (const entry of upcoming.byOutlet) expect(entry.pendingNet).toBe(entry.pendingGross - entry.pendingMdr);
  });

  it("filter outlet hanya memuat satu outlet dan rekeningnya", async () => {
    const upcoming = await settlements.upcoming("o2", now);
    expect(upcoming.byOutlet).toHaveLength(1);
    expect(upcoming.byOutlet[0].outlet.id).toBe("o2");
    expect(upcoming.account).toEqual(upcoming.byOutlet[0].account);
  });

  it("list: filter outlet dan status, paginasi, dan konsistensi status vs alasan gagal", async () => {
    const all = await settlements.list({ now });
    expect(all.meta).toMatchObject({ page: 1, perPage: 20, total: expect.any(Number) });
    expect(all.data.length).toBeLessThanOrEqual(20);
    for (const item of all.data) {
      if (item.status === "SUCCESS") expect(item.failureReason).toBeNull();
      else expect(item.failureReason).toEqual(expect.any(String));
      expect(item.netAmount).toBe(item.grossAmount - item.mdrAmount);
    }
    for (let index = 1; index < all.data.length; index += 1) {
      expect(all.data[index - 1].createdAt >= all.data[index].createdAt).toBe(true);
    }
    const o1 = await settlements.list({ outletId: "o1", now });
    expect(o1.data.every((item) => item.outlet?.id === "o1")).toBe(true);
    const failed = await settlements.list({ status: "FAILED", now });
    expect(failed.data.every((item) => item.status === "FAILED")).toBe(true);
    const small = await settlements.list({ size: 1, page: 2, now });
    expect(small.data.length).toBeLessThanOrEqual(1);
    expect(small.meta).toMatchObject({ page: 2, perPage: 1 });
  });

  it("list: dateFrom/dateTo membatasi hari WIB (inklusif) dan menggabung dengan status", async () => {
    const all = await settlements.list({ now, size: 100 });
    expect(all.data.length).toBeGreaterThan(0);
    const day = wibDay(new Date(all.data[0].createdAt));
    const expected = all.data.filter((item) => wibDay(new Date(item.createdAt)) === day);
    const one = await settlements.list({ now, size: 100, dateFrom: day, dateTo: day });
    expect(one.data.map((item) => item.id)).toEqual(expected.map((item) => item.id));
    expect(one.meta.total).toBe(expected.length);
    // Batas bawah dan atas bekerja sendiri-sendiri.
    expect((await settlements.list({ now, size: 100, dateFrom: "2999-01-01" })).data).toEqual([]);
    expect((await settlements.list({ now, size: 100, dateTo: "2000-01-01" })).data).toEqual([]);
    const failedOnDay = await settlements.list({ now, size: 100, dateFrom: day, dateTo: day, status: "FAILED" });
    expect(failedOnDay.data.map((item) => item.id)).toEqual(expected.filter((item) => item.status === "FAILED").map((item) => item.id));
  });

  it("settlementsForDay mengambil seluruh halaman dengan filter hari dan outlet yang sama", async () => {
    const page = (n: number) => ({
      data: [{ id: `S${n}` }],
      meta: { page: n, perPage: 100, total: 3, totalPages: 3 },
    });
    const spy = jest.spyOn(settlements, "list").mockImplementation(async ({ page: n = 1 }) => page(n) as never);
    try {
      const items = await settlementsForDay("o2", "2026-12-23", now);
      expect(items.map((item) => item.id)).toEqual(["S1", "S2", "S3"]);
      expect(spy.mock.calls.map(([query]) => query)).toEqual([1, 2, 3].map((n) => ({
        outletId: "o2", dateFrom: "2026-12-23", dateTo: "2026-12-23", now, page: n, size: 100,
      })));
    } finally {
      spy.mockRestore();
    }
  });

  it("settlementsForDay cukup satu panggilan bila hanya satu halaman", async () => {
    const spy = jest.spyOn(settlements, "list").mockResolvedValue({ data: [{ id: "S1" }], meta: { page: 1, perPage: 100, total: 1, totalPages: 1 } } as never);
    try {
      await expect(settlementsForDay(null, "2026-12-23", now)).resolves.toEqual([{ id: "S1" }]);
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
  });

  it("detail menjumlahkan pembayaran sesuai nominal settlement; id tidak dikenal -> 404", async () => {
    const { data: [item] } = await settlements.list({ status: "SUCCESS", size: 1 });
    expect(item).toBeDefined();
    const detail = await settlements.detail(item.id);
    expect(detail.payments.length).toBe(item.transactionCount);
    expect(detail.payments.reduce((sum, payment) => sum + payment.amount, 0)).toBe(item.grossAmount);
    expect(detail.payments.reduce((sum, payment) => sum + payment.mdrAmount, 0)).toBe(item.mdrAmount);
    expect(detail.payments.every((payment) => payment.netAmount === payment.amount - payment.mdrAmount)).toBe(true);
    expect(await failure(settlements.detail("STL-tidak-ada"))).toMatchObject({ status: 404 });
  });

  it("pembayaran QRIS POS menambah antrean settlement dan refund mengeluarkannya", async () => {
    await pos.activate();
    const item = await pos.createProduct({ categoryId: "cat-kopi", name: "Settlement uji", sellPrice: 40_000, unit: "gelas", unlimitedStock: true });
    const read = () => settlements.upcoming("o1");
    const before = await read();
    const order = await orders.checkoutQris({ items: [{ productId: item.id, quantity: 1 }], outletId: "o1" });
    expect((await read()).pendingGross).toBe(before.pendingGross); // pending belum masuk
    simulateMockPayment(order.payment!.paymentId!);
    const paid = await read();
    expect(paid.pendingGross - before.pendingGross).toBe(40_000);
    expect(paid.pendingCount - before.pendingCount).toBe(1);
    expect(paid.pendingMdr).toBe(before.pendingMdr); // <= Rp500.000: MDR 0

    await orders.refund(order.id, "Batal");
    const refunded = await read();
    expect(refunded.pendingGross).toBe(before.pendingGross);
  });
});
