import { confirmVoicePayment, recentVoicePayments, VOICE_PAYMENT_LOOKBACK_MS } from "@/services/payment-voice-feed";

const mockOrdersList = jest.fn();
const mockPaymentsList = jest.fn();
const mockPaymentsDetail = jest.fn();
jest.mock("@/services/orders", () => ({ orders: { list: (...a: unknown[]) => mockOrdersList(...a) } }));
jest.mock("@/services/payments", () => ({
  ...jest.requireActual("@/services/payments"),
  payments: { list: (...a: unknown[]) => mockPaymentsList(...a), detail: (...a: unknown[]) => mockPaymentsDetail(...a) },
}));

const NOW = Date.parse("2026-01-05T10:00:00.000Z");
const minutesAgo = (m: number) => new Date(NOW - m * 60_000).toISOString();
const pay = (id: string, extra: Record<string, unknown> = {}) => ({
  id, amount: 10_000, status: "SUCCESS", source: "STATIC_QRIS", method: "QRIS", createdAt: minutesAgo(5), completedAt: minutesAgo(4), outlet: { name: "Outlet A" }, ...extra,
});
const order = (id: string, extra: Record<string, unknown> = {}) => ({
  id, netTotal: 25_000, status: "PAID", method: "QRIS", createdAt: minutesAgo(3), outlet: { name: "Outlet B" }, ...extra,
});
const page = (data: unknown[], totalPages = 1) => ({ data, meta: { totalPages } });

beforeEach(() => jest.resetAllMocks());

describe("recentVoicePayments (pemilik)", () => {
  it("meminta riwayat pembayaran untuk jendela 20 menit (tanggal WIB) dan memetakan field", async () => {
    mockPaymentsList.mockResolvedValue(page([pay("a", { source: "TERIMA_PEMBAYARAN" })]));
    const items = await recentVoicePayments(false, NOW);
    expect(VOICE_PAYMENT_LOOKBACK_MS).toBe(20 * 60_000);
    expect(mockPaymentsList).toHaveBeenCalledWith({ page: 1, dateFrom: "2026-01-05", dateTo: "2026-01-05" });
    expect(items).toEqual([{
      id: "a", outletName: "Outlet A", label: "Terima Pembayaran", amount: 10_000,
      createdAt: Date.parse(minutesAgo(4)), confirmMethod: false, eligible: true,
    }]);
  });

  it("jendela melewati tengah malam WIB -> dateFrom hari sebelumnya", async () => {
    mockPaymentsList.mockResolvedValue(page([]));
    await recentVoicePayments(false, Date.parse("2026-01-05T17:10:00.000Z")); // 00:10 WIB 6 Jan
    expect(mockPaymentsList).toHaveBeenCalledWith(expect.objectContaining({ dateFrom: "2026-01-05", dateTo: "2026-01-06" }));
  });

  it("memfilter: di luar jendela, tidak sukses, tunai, nominal tidak valid", async () => {
    mockPaymentsList.mockResolvedValue(page([
      pay("old", { completedAt: minutesAgo(30) }),
      pay("pending", { status: "PENDING" }),
      pay("cash", { method: "CASH" }),
      pay("zero", { amount: 0 }),
      pay("frac", { amount: 10.5 }),
      pay("ok"),
    ]));
    expect((await recentVoicePayments(false, NOW)).map((item) => item.id)).toEqual(["ok"]);
  });

  it("memakai createdAt bila completedAt kosong dan label cadangan QRIS untuk source tak dikenal", async () => {
    mockPaymentsList.mockResolvedValue(page([pay("a", { completedAt: null, source: "LAIN", createdAt: minutesAgo(6) })]));
    const [item] = await recentVoicePayments(false, NOW);
    expect(item).toMatchObject({ label: "QRIS", createdAt: Date.parse(minutesAgo(6)) });
  });

  it("POS tanpa method meminta konfirmasi metode; tetap eligible (bukan CASH)", async () => {
    mockPaymentsList.mockResolvedValue(page([pay("a", { source: "POS", method: null })]));
    expect(await recentVoicePayments(false, NOW)).toEqual([expect.objectContaining({ confirmMethod: true, eligible: true, label: "Kasir (POS)" })]);
  });

  it("lanjut ke halaman berikut selama halaman masih berisi item dalam jendela; urut lama -> baru; dedup per id", async () => {
    mockPaymentsList
      .mockResolvedValueOnce(page([pay("b", { completedAt: minutesAgo(1) }), pay("a", { completedAt: minutesAgo(9) })], 3))
      .mockResolvedValueOnce(page([pay("a", { completedAt: minutesAgo(9) }), pay("c", { completedAt: minutesAgo(15) })], 3))
      .mockResolvedValueOnce(page([pay("d", { completedAt: minutesAgo(40) })], 3));
    const ids = (await recentVoicePayments(false, NOW)).map((item) => item.id);
    expect(ids).toEqual(["c", "a", "b"]);
    expect(mockPaymentsList).toHaveBeenCalledTimes(3);
  });

  it("berhenti di halaman terakhir walau semua item dalam jendela", async () => {
    mockPaymentsList.mockResolvedValue(page([pay("a")], 1));
    await recentVoicePayments(false, NOW);
    expect(mockPaymentsList).toHaveBeenCalledTimes(1);
  });

  it("galat dari service merambat", async () => {
    mockPaymentsList.mockRejectedValue(new Error("offline"));
    await expect(recentVoicePayments(false, NOW)).rejects.toThrow("offline");
  });
});

describe("recentVoicePayments (kasir)", () => {
  it("memakai orders QRIS PAID dan memetakan netTotal", async () => {
    mockOrdersList.mockResolvedValue(page([order("o1"), order("o2", { status: "PENDING" }), order("o3", { method: "CASH" })]));
    const items = await recentVoicePayments(true, NOW);
    expect(mockOrdersList).toHaveBeenCalledWith({ page: 1, dateFrom: "2026-01-05", dateTo: "2026-01-05", status: "PAID", method: "QRIS" });
    expect(mockPaymentsList).not.toHaveBeenCalled();
    expect(items).toEqual([{
      id: "o1", outletName: "Outlet B", label: "QRIS POS", amount: 25_000,
      createdAt: Date.parse(minutesAgo(3)), confirmMethod: false, eligible: true,
    }]);
  });
});

describe("confirmVoicePayment", () => {
  it("true hanya bila SUCCESS dan metode QRIS", async () => {
    mockPaymentsDetail.mockResolvedValueOnce({ status: "SUCCESS", method: "QRIS" });
    await expect(confirmVoicePayment("p1")).resolves.toBe(true);
    expect(mockPaymentsDetail).toHaveBeenCalledWith("p1");
    mockPaymentsDetail.mockResolvedValueOnce({ status: "SUCCESS", method: "CASH" });
    await expect(confirmVoicePayment("p1")).resolves.toBe(false);
    mockPaymentsDetail.mockResolvedValueOnce({ status: "PENDING", method: "QRIS" });
    await expect(confirmVoicePayment("p1")).resolves.toBe(false);
    mockPaymentsDetail.mockResolvedValueOnce({ status: "SUCCESS", method: null });
    await expect(confirmVoicePayment("p1")).resolves.toBe(false);
  });
});
