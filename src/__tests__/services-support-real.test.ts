/** Adapter real untuk pencarian transaksi dan pengaduan, dengan dan tanpa flag backend. */
const fetchMock = jest.fn();
const reply = (status: number, body: unknown) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => body });

function load(enabled: boolean) {
  process.env.EXPO_PUBLIC_USE_MOCK = "false";
  process.env.EXPO_PUBLIC_API_BASE_URL = "https://api.test";
  process.env.EXPO_PUBLIC_PAYMENT_SEARCH_ENABLED = String(enabled);
  process.env.EXPO_PUBLIC_SUPPORT_TICKETS_ENABLED = String(enabled);
  let m!: { session: typeof import("@/store/session-store"); pay: typeof import("@/services/payments"); sup: typeof import("@/services/support") };
  jest.isolateModules(() => {
    m = { session: require("@/store/session-store"), pay: require("@/services/payments"), sup: require("@/services/support") };
  });
  m.session.useAuthStore.setState({
    user: { fullName: "Rina", email: "r@x.id", role: "OWNER" },
    token: { accessToken: "a", refreshToken: "r", tokenType: "Bearer", expiresIn: 900 },
  });
  return m;
}
const lastUrl = () => new URL(fetchMock.mock.calls.at(-1)[0]);
const env = { ...process.env };

beforeEach(() => { fetchMock.mockReset(); global.fetch = fetchMock as never; });
afterAll(() => { process.env = env; });

describe("pencarian transaksi (real)", () => {
  const items = [{ id: "a", amount: 45_000 }, { id: "b", amount: 10_000 }];

  it("tanpa flag: nominal disaring di aplikasi dan parameternya tidak dikirim", async () => {
    const { pay } = load(false);
    fetchMock.mockResolvedValue(reply(200, { data: items, meta: { totalPages: 3, total: 250 } }));
    await expect(pay.payments.list({ page: 1, amount: 45_000 })).resolves.toEqual({ data: [items[0]], meta: { totalPages: 3 } });
    expect(lastUrl().searchParams.get("size")).toBe("100");
    expect(lastUrl().searchParams.has("amount")).toBe(false);
  });

  it("tanpa flag: nomor referensi ditolak sebelum memanggil server", async () => {
    const { pay } = load(false);
    await expect(pay.payments.list({ page: 1, reference: "REF-1" })).rejects.toThrow("belum tersedia");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("dengan flag: amount dan reference dikirim ke server", async () => {
    const { pay } = load(true);
    fetchMock.mockResolvedValue(reply(200, { data: [items[0]], meta: { totalPages: 1, total: 1 } }));
    await pay.payments.list({ page: 1, amount: 45_000 });
    expect(Object.fromEntries(lastUrl().searchParams)).toEqual({ page: "1", size: "20", status: "SUCCESS", amount: "45000" });
    await pay.payments.list({ page: 1, reference: "REF-1" });
    expect(lastUrl().searchParams.get("reference")).toBe("REF-1");
  });

  it("ID transaksi: 404 berarti kosong, galat lain tetap dilempar", async () => {
    const { pay } = load(false);
    const search = { kind: "id", id: "x" } as const;
    fetchMock.mockResolvedValueOnce(reply(200, { data: { id: "x", method: "QRIS" } }));
    expect((await pay.searchPayments(search, { page: 1 })).data).toHaveLength(1);
    fetchMock.mockResolvedValueOnce(reply(404, { error: { message: "Tidak ada" } }));
    expect((await pay.searchPayments(search, { page: 1 })).data).toEqual([]);
    fetchMock.mockResolvedValueOnce(reply(500, { error: { message: "Rusak" } }));
    await expect(pay.searchPayments(search, { page: 1 })).rejects.toThrow("Rusak");
  });
});

describe("pengaduan (real)", () => {
  it("mengikuti flag", () => {
    expect(load(false).sup.supportTicketsEnabled).toBe(false);
    expect(load(true).sup.supportTicketsEnabled).toBe(true);
  });

  it("memakai path dan payload kontrak", async () => {
    const { sup } = load(true);
    fetchMock.mockResolvedValue(reply(200, { data: {}, meta: {} }));
    await sup.support.list({ page: 2, paymentId: "p1" });
    expect(lastUrl().pathname + lastUrl().search).toBe("/support/tickets?page=2&size=20&paymentId=p1");
    await sup.support.detail("t/1");
    expect(lastUrl().pathname).toBe("/support/tickets/t%2F1");
    const input = { requestId: "r1", category: "OTHER", description: "Isi pengaduan" } as const;
    await sup.support.create(input);
    expect(fetchMock.mock.calls.at(-1)[1]).toMatchObject({ method: "POST", body: JSON.stringify(input) });
    await sup.support.reply("t1", { requestId: "r2", body: "Halo" });
    expect(lastUrl().pathname).toBe("/support/tickets/t1/messages");
  });
});
