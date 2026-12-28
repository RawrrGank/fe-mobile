import { setMockActor, MOCK_OWNER } from "@/mocks/session";
import { mockOrders, mockPos } from "@/mocks/pos";
import { mockShifts } from "@/mocks/shifts";
import { OUTLETS } from "@/mocks/fixtures";

const outletId = OUTLETS[0].id;
const andi = { id: "csh-andi", role: "CASHIER" as const, name: "Andi Pratama", outletId };
const sell = () => mockOrders.checkoutCash({ outletId, items: [{ productId: "p-2", quantity: 1 }], cashReceived: 50_000 });

beforeAll(async () => { setMockActor(MOCK_OWNER); await mockPos.activate(); });
afterAll(() => setMockActor(MOCK_OWNER));

it("satu shift penuh: modal, penjualan, refund, lalu ditutup dengan selisih", async () => {
  await expect(mockShifts.current(outletId)).resolves.toBeNull();
  await sell(); // sebelum shift dibuka, tidak dihitung
  await new Promise((resolve) => setTimeout(resolve, 5));
  const input = { requestId: "open-1", outletId, openingCash: 100_000 };
  const shift = await mockShifts.open(input);
  await expect(mockShifts.open(input)).resolves.toMatchObject({ id: shift.id });
  await expect(mockShifts.open({ ...input, requestId: "open-2" })).rejects.toMatchObject({ code: "SHIFT_ALREADY_OPEN" });

  const first = await sell();
  await sell();
  await mockOrders.checkoutQris({ outletId, items: [{ productId: "p-2", quantity: 1 }] });
  await mockOrders.refund(first.id, "Salah pesan");
  // Penjualan kasir lain tidak masuk shift ini.
  setMockActor(andi);
  await sell();
  setMockActor(MOCK_OWNER);

  await expect(mockShifts.current(outletId)).resolves.toMatchObject({
    cash: { count: 2, amount: 36_000 }, cashRefund: { count: 1, amount: 18_000 }, qris: { count: 0 }, pendingCount: 1, expectedCash: 118_000,
  });

  const close = { requestId: "close-1", countedCash: 113_000, expectedCash: 118_000 };
  await expect(mockShifts.close(shift.id, { ...close, expectedCash: 100_000 })).rejects.toMatchObject({ code: "SHIFT_TOTALS_CHANGED" });
  await expect(mockShifts.close(shift.id, close)).rejects.toMatchObject({ details: [{ field: "note", code: "REQUIRED", message: expect.any(String) }] });
  const closed = await mockShifts.close(shift.id, { ...close, note: "Salah kembalian" });
  expect(closed).toMatchObject({ status: "CLOSED", difference: -5_000 });
  await expect(mockShifts.close(shift.id, { ...close, note: "Salah kembalian" })).resolves.toEqual(closed);

  await sell(); // setelah ditutup, rekap tidak berubah
  await expect(mockShifts.detail(shift.id)).resolves.toEqual(closed);
  await expect(mockShifts.current(outletId)).resolves.toBeNull();
});

it("kasir hanya melihat shift miliknya", async () => {
  setMockActor(andi);
  const { data } = await mockShifts.list({ page: 1 });
  expect(data.map((item) => item.cashierId)).toEqual(["csh-andi"]);
  await expect(mockShifts.detail("shift-2")).rejects.toMatchObject({ status: 404 });
  setMockActor(MOCK_OWNER);
  expect((await mockShifts.list({ page: 1, outletId })).data).toHaveLength(2);
});

describe("adapter real", () => {
  const env = { ...process.env };
  const fetchMock = jest.fn(async (..._args: unknown[]) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ data: null }) }));
  afterEach(() => { process.env = { ...env }; });

  function load(flag?: string) {
    process.env.EXPO_PUBLIC_USE_MOCK = "false";
    process.env.EXPO_PUBLIC_API_BASE_URL = "https://api.test";
    process.env.EXPO_PUBLIC_POS_SHIFTS_ENABLED = flag;
    global.fetch = fetchMock as never;
    let service!: typeof import("@/services/shifts");
    jest.isolateModules(() => {
      const session = require("@/store/session-store");
      service = require("@/services/shifts");
      session.useAuthStore.setState({ user: { fullName: "R", email: "r@x.id", role: "OWNER" }, token: { accessToken: "a", refreshToken: "r", tokenType: "Bearer", expiresIn: 900 } });
    });
    return service;
  }

  it("terkunci tanpa flag", () => {
    expect(load("false").shiftsEnabled).toBe(false);
    expect(load("true").shiftsEnabled).toBe(true);
  });

  it("memakai endpoint sesuai handoff; `data: null` berarti tidak ada shift terbuka", async () => {
    const { shifts } = load("true");
    await expect(shifts.current("o 1")).resolves.toBeNull();
    await shifts.close("s/1", { requestId: "r", countedCash: 1, expectedCash: 1 });
    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls).toEqual(["https://api.test/pos/shifts/current?outletId=o+1", "https://api.test/pos/shifts/s%2F1/close"]);
  });
});
