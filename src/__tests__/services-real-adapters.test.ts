/**
 * Adapter real (EXPO_PUBLIC_USE_MOCK=false) dengan fetch yang di-stub: memeriksa method, path, query,
 * payload, bearer, dan perlakuan 204 untuk setiap service di src/services.
 */
const BASE = "https://api.test";
const TOKEN = "access-1";

const mockExpoFetch = jest.fn();
jest.mock("expo/fetch", () => ({ fetch: (...args: unknown[]) => mockExpoFetch(...args) }));
jest.mock("expo-file-system", () => ({
  File: class extends Blob {
    uri: string;
    exists = true;
    constructor(uri: string) { super(["x"]); this.uri = uri; }
  },
}));

type Init = { method?: string; headers: Record<string, string>; body?: unknown };
const fetchMock = jest.fn<Promise<unknown>, [string, Init]>();

function reply(status: number, body?: unknown, headers: Record<string, string> = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (key: string) => headers[key] ?? null },
    json: async () => {
      if (body === undefined) throw new SyntaxError("kosong");
      return body;
    },
    arrayBuffer: async () => (body as Uint8Array).buffer,
  };
}
const ok = (payload: unknown = {}) => reply(200, { data: payload });

function load(notesEnabled = false) {
  process.env.EXPO_PUBLIC_POS_ITEM_NOTES_ENABLED = String(notesEnabled);
  process.env.EXPO_PUBLIC_USE_MOCK = "false";
  process.env.EXPO_PUBLIC_API_BASE_URL = BASE;
  let m!: {
    session: typeof import("@/store/session-store");
    outletStore: typeof import("@/store/outlet-store");
    auth: typeof import("@/services/auth").auth;
    onboarding: typeof import("@/services/onboarding").onboarding;
    orders: typeof import("@/services/orders").orders;
    pos: typeof import("@/services/pos").pos;
    reports: typeof import("@/services/reports").reports;
    analytics: typeof import("@/services/analytics").analytics;
    payments: typeof import("@/services/payments");
    settlements: typeof import("@/services/settlements").settlements;
    notifications: typeof import("@/services/notifications").notifications;
    cashiers: typeof import("@/services/cashiers").cashiers;
    outlets: typeof import("@/services/outlets");
    account: typeof import("@/services/account").account;
    kasir: typeof import("@/services/kasir-summary");
  };
  jest.isolateModules(() => {
    m = {
      session: require("@/store/session-store"),
      outletStore: require("@/store/outlet-store"),
      auth: require("@/services/auth").auth,
      onboarding: require("@/services/onboarding").onboarding,
      orders: require("@/services/orders").orders,
      pos: require("@/services/pos").pos,
      reports: require("@/services/reports").reports,
      analytics: require("@/services/analytics").analytics,
      payments: require("@/services/payments"),
      settlements: require("@/services/settlements").settlements,
      notifications: require("@/services/notifications").notifications,
      cashiers: require("@/services/cashiers").cashiers,
      outlets: require("@/services/outlets"),
      account: require("@/services/account").account,
      kasir: require("@/services/kasir-summary"),
    };
  });
  m.session.useAuthStore.setState({
    user: { fullName: "Rina", email: "r@x.id", role: "OWNER" },
    token: { accessToken: TOKEN, refreshToken: "refresh-1", tokenType: "Bearer", expiresIn: 900 },
  });
  return m;
}

/** Ringkasan request ke-`index`: method, path+query, bearer, dan body JSON. */
function req(index = 0) {
  const [url, init] = fetchMock.mock.calls[index];
  expect(url.startsWith(BASE)).toBe(true);
  return {
    method: init.method ?? "GET",
    path: url.slice(BASE.length),
    bearer: init.headers.Authorization,
    body: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
  };
}
/** `bearer`: string = header yang diharapkan, null = tidak boleh ada Authorization. */
const expectReq = (index: number, method: string, path: string, body?: unknown, bearer: string | null = `Bearer ${TOKEN}`) =>
  expect(req(index)).toEqual({ method, path, bearer: bearer ?? undefined, body });

let m: ReturnType<typeof load>;
beforeEach(() => {
  fetchMock.mockReset();
  mockExpoFetch.mockReset();
  (globalThis as { fetch: unknown }).fetch = fetchMock;
  fetchMock.mockResolvedValue(ok({}));
  m = load();
});

describe("auth (real)", () => {
  it("login dan cashierLogin tanpa bearer, membuka envelope data", async () => {
    const session = { user: { role: "OWNER", name: "Rina" }, token: { accessToken: "a" } };
    fetchMock.mockResolvedValueOnce(ok(session));
    await expect(m.auth.login({ identifier: "r@x.id", password: "P" })).resolves.toEqual(session);
    expectReq(0, "POST", "/auth/login", { identifier: "r@x.id", password: "P" }, null);

    await m.auth.cashierLogin({ outletCode: "k7q2-01", username: "k7q2.andi", password: "P" });
    expectReq(1, "POST", "/auth/cashier/login", { outletCode: "k7q2-01", username: "k7q2.andi", password: "P" }, null);
  });

  it("register mengirim payload apa adanya dan mengembalikan userId + otpRequired", async () => {
    fetchMock.mockResolvedValueOnce(ok({ userId: "u1", otpRequired: true }));
    const body = { name: "Budi", email: "b@x.id", phone: "081234567890", password: "Rahasia123" };
    await expect(m.auth.register(body)).resolves.toEqual({ userId: "u1", otpRequired: true });
    expectReq(0, "POST", "/auth/register", body, null);
  });

  it("OTP registrasi memakai purpose REGISTRATION dan respons 204 menjadi undefined", async () => {
    fetchMock.mockResolvedValue(reply(204));
    await expect(m.auth.verifyOtp("b@x.id", "123456")).resolves.toBeUndefined();
    expectReq(0, "POST", "/auth/otp/verify", { email: "b@x.id", otp: "123456", purpose: "REGISTRATION" }, null);
    await expect(m.auth.resendOtp("b@x.id")).resolves.toBeUndefined();
    expectReq(1, "POST", "/auth/otp/resend", { email: "b@x.id", purpose: "REGISTRATION" }, null);
  });

  it("alur lupa password: forgot, verify (PASSWORD_RESET), reset tanpa bearer", async () => {
    fetchMock.mockResolvedValue(reply(204));
    await m.auth.forgotPassword("r@x.id");
    await m.auth.verifyPasswordResetOtp("r@x.id", "123456");
    await m.auth.resetPassword({ email: "r@x.id", otp: "123456", newPassword: "Baru12345" });
    expectReq(0, "POST", "/auth/password/forgot", { email: "r@x.id" }, null);
    expectReq(1, "POST", "/auth/otp/verify", { email: "r@x.id", otp: "123456", purpose: "PASSWORD_RESET" }, null);
    expectReq(2, "POST", "/auth/password/reset", { email: "r@x.id", otp: "123456", newPassword: "Baru12345" }, null);
  });

  it("refresh, logout, logoutAll, me, changePassword", async () => {
    fetchMock.mockResolvedValueOnce(ok({ accessToken: "n" }));
    await m.auth.refresh("rt");
    expectReq(0, "POST", "/auth/refresh", { refreshToken: "rt" }, null);

    fetchMock.mockResolvedValue(reply(204));
    await m.auth.logout({ accessToken: "at", refreshToken: "rt", tokenType: "Bearer", expiresIn: 1 });
    expectReq(1, "POST", "/auth/logout", { refreshToken: "rt" }, "Bearer at");
    await m.auth.logoutAll("at");
    expectReq(2, "POST", "/auth/logout-all", undefined, "Bearer at");

    fetchMock.mockResolvedValueOnce(ok({ role: "OWNER", name: "Rina" }));
    await m.auth.me("at");
    expectReq(3, "GET", "/auth/me", undefined, "Bearer at");

    await m.auth.changePassword("at", "lama", "baru");
    expectReq(4, "PATCH", "/auth/me/password", { oldPassword: "lama", newPassword: "baru" }, "Bearer at");
  });

  it("error register 409 (duplikat) dan 429 (rate limit) menjadi ApiError lengkap", async () => {
    fetchMock.mockResolvedValueOnce(reply(409, { error: { code: "EMAIL_ALREADY_USED", message: "Email sudah digunakan." } }));
    await expect(m.auth.register({ name: "a", email: "a@x.id", phone: "0811", password: "x" })).rejects.toMatchObject({ status: 409, code: "EMAIL_ALREADY_USED" });
    fetchMock.mockResolvedValueOnce(reply(429, { error: { code: "OTP_RESEND_LIMIT", message: "Batas" } }, { "Retry-After": "120" }));
    await expect(m.auth.resendOtp("a@x.id")).rejects.toMatchObject({ status: 429, code: "OTP_RESEND_LIMIT", retryAfterSeconds: 120 });
  });
});

describe("onboarding (real)", () => {
  const photo = { uri: "file:///ktp.jpg", fileName: "ktp.jpg", sizeBytes: 1000 };

  it("endpoint draft: check rekening (tanpa bearer), get, save (PUT), summary, submit", async () => {
    await m.onboarding.checkBankAccount({ accountNumber: "123", phone: "0812" });
    expectReq(0, "POST", "/onboarding/bank-account/check", { accountNumber: "123", phone: "0812" }, null);
    await m.onboarding.get("tk");
    expectReq(1, "GET", "/onboarding/application", undefined, "Bearer tk");
    await m.onboarding.save("tk", { owner: { name: "Rina" } });
    expectReq(2, "PUT", "/onboarding/application", { owner: { name: "Rina" } }, "Bearer tk");
    await m.onboarding.summary("tk");
    expectReq(3, "GET", "/onboarding/application/summary", undefined, "Bearer tk");
    const consent = { agreeTerms: true, agreeDataPrivacy: true, termsVersion: "1" };
    await m.onboarding.submit("tk", consent);
    expectReq(4, "POST", "/onboarding/application/submit", consent, "Bearer tk");
  });

  it("preview/remove meng-encode id dokumen; remove 204; referensi kategori dan kota", async () => {
    await m.onboarding.preview("tk", "doc/1");
    expectReq(0, "GET", "/onboarding/application/documents/doc%2F1/signed-url", undefined, "Bearer tk");
    fetchMock.mockResolvedValueOnce(reply(204));
    await expect(m.onboarding.remove("tk", "doc-1")).resolves.toBeUndefined();
    expectReq(1, "DELETE", "/onboarding/application/documents/doc-1", undefined, "Bearer tk");
    await m.onboarding.categories("tk");
    expectReq(2, "GET", "/reference/business-types", undefined, "Bearer tk");
    await m.onboarding.cities("tk");
    expectReq(3, "GET", "/reference/cities", undefined, "Bearer tk");
  });

  it("upload mengirim multipart (type + file) lewat expo fetch dengan bearer", async () => {
    mockExpoFetch.mockResolvedValueOnce(ok({ id: "d1", type: "KTP", reviewStatus: "PENDING" }));
    await expect(m.onboarding.upload("tk", "KTP", photo)).resolves.toMatchObject({ id: "d1" });
    expect(fetchMock).not.toHaveBeenCalled();
    const [url, init] = mockExpoFetch.mock.calls[0];
    expect(url).toBe(`${BASE}/onboarding/application/documents`);
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer tk");
    expect(init.body.get("type")).toBe("KTP");
    expect(init.body.has("file")).toBe(true);
  });

  it("upload menolak MIME tidak didukung dan >5 MB sebelum jaringan", async () => {
    await expect(m.onboarding.upload("tk", "KTP", { ...photo, fileName: "ktp.gif" })).rejects.toMatchObject({ status: 415 });
    await expect(m.onboarding.upload("tk", "KTP", { ...photo, sizeBytes: 5 * 1024 * 1024 + 1 })).rejects.toMatchObject({ status: 413 });
    expect(mockExpoFetch).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("orders (real)", () => {
  it.each([false, true])("checkout mempertahankan catatan bill dan mengikuti dukungan catatan item %s", async (notesEnabled) => {
    m = load(notesEnabled);
    await m.orders.validate([{ productId: "p1", quantity: 2 }], "o1");
    expectReq(0, "POST", "/pos/cart/validate", { items: [{ productId: "p1", quantity: 2 }], outletId: "o1" });
    const cash = { outletId: "o1", items: [{ productId: "p1", quantity: 2, note: "Tanpa gula" }], discount: { type: "PERCENT", value: 10 } as const, orderNote: "Dine in", cashReceived: 100_000 };
    await m.orders.checkoutCash(cash);
    const items = notesEnabled ? cash.items : [{ productId: "p1", quantity: 2 }];
    expectReq(1, "POST", "/pos/orders/checkout/cash", { ...cash, items });
    const { cashReceived: _unused, ...qris } = cash;
    await m.orders.checkoutQris(qris);
    expectReq(2, "POST", "/pos/orders/checkout/qris", { ...qris, items });
    const cpm = { qrContent: "QR", requestId: "r1" };
    await m.orders.checkoutCpm({ ...qris, ...cpm });
    expectReq(3, "POST", "/pos/orders/checkout/cpm", { ...qris, ...cpm, items });
  });

  it("list: page + size 20 selalu ada, filter kosong tidak dikirim", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, { data: [], meta: { page: 2, perPage: 20, total: 0, totalPages: 0 } }));
    await expect(m.orders.list({ page: 2, status: "PAID", method: "CASH", cashierId: "", outletId: "o1", dateFrom: "2026-12-01", dateTo: "2026-12-07" }))
      .resolves.toEqual({ data: [], meta: { page: 2, perPage: 20, total: 0, totalPages: 0 } });
    const { path } = req(0);
    const [route, query] = path.split("?");
    expect(route).toBe("/pos/orders");
    expect(Object.fromEntries(new URLSearchParams(query))).toEqual({
      page: "2", size: "20", status: "PAID", method: "CASH", outletId: "o1", dateFrom: "2026-12-01", dateTo: "2026-12-07",
    });
  });

  it("detail, receipt, cancel, reopen, refund memakai path ter-encode dan method yang benar", async () => {
    await m.orders.detail("a/b");
    expectReq(0, "GET", "/pos/orders/a%2Fb");
    await m.orders.receipt("o1");
    expectReq(1, "GET", "/pos/orders/o1/receipt");
    await m.orders.cancel("o1");
    expectReq(2, "POST", "/pos/orders/o1/cancel");
    await m.orders.reopen("o1");
    expectReq(3, "POST", "/pos/orders/o1/reopen");
    await m.orders.refund("o1", "Salah pesan");
    expectReq(4, "POST", "/pos/orders/o1/refund", { reason: "Salah pesan" });
  });

  it("error bisnis dari server diteruskan: QRIS Rp0, stok kurang, refund ganda, refund > 7 hari", async () => {
    const cases: [number, string][] = [[409, "QRIS_MIN_AMOUNT"], [422, "INSUFFICIENT_STOCK"], [409, "INVALID_TRANSITION"], [409, "REFUND_WINDOW_EXPIRED"]];
    for (const [status, code] of cases) {
      fetchMock.mockResolvedValueOnce(reply(status, { error: { code, message: code } }));
      await expect(m.orders.refund("o1", "x")).rejects.toMatchObject({ status, code });
    }
  });
});

describe("pos (real)", () => {
  it("status, activate, deactivate", async () => {
    await m.pos.status();
    expectReq(0, "GET", "/pos/status");
    await m.pos.activate();
    expectReq(1, "POST", "/pos/activate");
    await m.pos.deactivate();
    expectReq(2, "POST", "/pos/deactivate");
  });

  it("kategori: query outlet, buat, ganti nama, hapus (204), salin katalog", async () => {
    await m.pos.categories();
    expectReq(0, "GET", "/pos/categories");
    await m.pos.categories("o 1");
    expectReq(1, "GET", "/pos/categories?outletId=o%201");
    await m.pos.createCategory("Kopi", "o1");
    expectReq(2, "POST", "/pos/categories", { name: "Kopi", outletId: "o1" });
    await m.pos.renameCategory("c/1", "Teh");
    expectReq(3, "PATCH", "/pos/categories/c%2F1", { name: "Teh" });
    fetchMock.mockResolvedValueOnce(reply(204));
    await expect(m.pos.deleteCategory("c1")).resolves.toBeUndefined();
    expectReq(4, "DELETE", "/pos/categories/c1");
    await m.pos.copyCatalog("o1", "o2");
    expectReq(5, "POST", "/pos/catalog/copy", { sourceOutletId: "o1", targetOutletId: "o2" });
  });

  it("kategori duplikat atau berisi produk -> 409 diteruskan", async () => {
    fetchMock.mockResolvedValueOnce(reply(409, { error: { code: "CATEGORY_NAME_TAKEN", message: "x" } }));
    await expect(m.pos.createCategory("Kopi")).rejects.toMatchObject({ code: "CATEGORY_NAME_TAKEN" });
    fetchMock.mockResolvedValueOnce(reply(409, { error: { code: "CATEGORY_NOT_EMPTY", message: "x" } }));
    await expect(m.pos.deleteCategory("c1")).rejects.toMatchObject({ code: "CATEGORY_NOT_EMPTY" });
  });

  it("products: pencarian di-trim, active=false tetap dikirim, outlet ditambahkan ke query", async () => {
    await m.pos.products({ page: 1 });
    expect(Object.fromEntries(new URLSearchParams(req(0).path.split("?")[1]))).toEqual({ page: "1", size: "20" });

    await m.pos.products({ page: 3, size: 5, search: "  kopi  ", categoryId: "c1", active: false, outletId: "o1" });
    const [route, query] = req(1).path.split("?");
    expect(route).toBe("/pos/products");
    expect(Object.fromEntries(new URLSearchParams(query))).toEqual({
      page: "3", size: "5", search: "kopi", categoryId: "c1", active: "false", outletId: "o1",
    });

    await m.pos.products({ page: 1, search: "   " });
    expect(new URLSearchParams(req(2).path.split("?")[1]).has("search")).toBe(false);
  });

  it("CRUD produk dan status", async () => {
    await m.pos.product("p1", "o1");
    expectReq(0, "GET", "/pos/products/p1?outletId=o1");
    const input = { categoryId: "c1", name: "Kopi", sellPrice: 20_000, unit: "gelas", initialStock: 5, outletIds: ["o1", "o2"] };
    await m.pos.createProduct(input);
    expectReq(1, "POST", "/pos/products", input);
    const update = { categoryId: "c1", name: "Kopi 2", sellPrice: 21_000, unit: "gelas" };
    await m.pos.updateProduct("p1", update);
    expectReq(2, "PATCH", "/pos/products/p1", update);
    await m.pos.setProductStatus("p1", false);
    expectReq(3, "PATCH", "/pos/products/p1/status", { active: false });
    fetchMock.mockResolvedValueOnce(reply(204));
    await m.pos.deleteProduct("p1");
    expectReq(4, "DELETE", "/pos/products/p1");
  });

  it("stok: koreksi mengirim tipe/jumlah/catatan; riwayat dan stok menipis membawa outlet", async () => {
    await m.pos.changeStock("p1", { type: "ADJUSTMENT", quantity: -2, note: "Rusak" });
    expectReq(0, "POST", "/pos/products/p1/stock", { type: "ADJUSTMENT", quantity: -2, note: "Rusak" });
    await m.pos.stockHistory("p1", 2);
    expectReq(1, "GET", "/pos/products/p1/stock/history?page=2&size=20");
    await m.pos.stockHistory("p1", 1, "o1");
    expectReq(2, "GET", "/pos/products/p1/stock/history?page=1&size=20&outletId=o1");
    await m.pos.lowStock();
    expectReq(3, "GET", "/pos/stock/low");
    await m.pos.lowStock("o1");
    expectReq(4, "GET", "/pos/stock/low?outletId=o1");
  });

  it("foto produk: unggah multipart ke /images, hapus 204; PDF dan >2 MB ditolak sebelum jaringan", async () => {
    mockExpoFetch.mockResolvedValueOnce(ok({ id: "img1", url: "u" }));
    await expect(m.pos.uploadImage("p1", { uri: "file:///a.png", fileName: "a.png", sizeBytes: 100 })).resolves.toMatchObject({ id: "img1" });
    const [url, init] = mockExpoFetch.mock.calls[0];
    expect(url).toBe(`${BASE}/pos/products/p1/images`);
    expect(init.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(init.body.has("file")).toBe(true);

    await expect(m.pos.uploadImage("p1", { uri: "f", fileName: "a.pdf", sizeBytes: 1 })).rejects.toMatchObject({ status: 415 });
    await expect(m.pos.uploadImage("p1", { uri: "f", fileName: "a.jpg", sizeBytes: 2 * 1024 * 1024 + 1 })).rejects.toMatchObject({ status: 413 });
    expect(mockExpoFetch).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce(reply(204));
    await m.pos.deleteImage("p1", "img/1");
    expectReq(0, "DELETE", "/pos/products/p1/images/img%2F1");
  });
});

describe("reports dan analytics (real)", () => {
  it("laporan penjualan dan kasir: dateFrom/dateTo + outlet opsional", async () => {
    await m.reports.sales("2026-12-01", "2026-12-07");
    expectReq(0, "GET", "/pos/reports/sales?dateFrom=2026-12-01&dateTo=2026-12-07");
    await m.reports.sales("2026-12-01", "2026-12-07", "o1");
    expectReq(1, "GET", "/pos/reports/sales?dateFrom=2026-12-01&dateTo=2026-12-07&outletId=o1");
    await m.reports.cashiers("2026-12-01", "2026-12-07", null);
    expectReq(2, "GET", "/pos/reports/cashiers?dateFrom=2026-12-01&dateTo=2026-12-07");
  });

  it("analytics: revenue, by-source, busy-hours; outlet null/kosong dibuang", async () => {
    const range = { dateFrom: "2026-12-01", dateTo: "2026-12-07" };
    await m.analytics.revenue(range, "o1");
    expectReq(0, "GET", "/analytics/revenue?dateFrom=2026-12-01&dateTo=2026-12-07&outletId=o1");
    await m.analytics.bySource(range, null);
    expectReq(1, "GET", "/analytics/by-source?dateFrom=2026-12-01&dateTo=2026-12-07");
    await m.analytics.busyHours(range);
    expectReq(2, "GET", "/analytics/busy-hours?dateFrom=2026-12-01&dateTo=2026-12-07");
  });

  it("exportRecap meminta MIME sesuai format dan mengembalikan byte", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, new Uint8Array([37, 80]), { "Content-Type": "application/pdf" }));
    await expect(m.analytics.exportRecap("2026-12", "pdf", "o1")).resolves.toEqual(new Uint8Array([37, 80]));
    expectReq(0, "GET", "/analytics/revenue/export?month=2026-12&format=pdf&outletId=o1");
    expect((fetchMock.mock.calls[0][1] as Init).headers.Accept).toBe("application/pdf");
    fetchMock.mockResolvedValueOnce(reply(200, new Uint8Array([1]), { "Content-Type": "text/csv" }));
    await m.analytics.exportRecap("2026-12", "csv", null, "order-kasir");
    expectReq(1, "GET", "/analytics/revenue/export?month=2026-12&format=csv&dataset=order-kasir");
    expect((fetchMock.mock.calls[1][1] as Init).headers.Accept).toBe("text/csv");
  });
});

describe("payments dan settlements (real)", () => {
  it("limits, QR statis (outlet 'all' atau kosong tidak ditambahkan), QR dinamis, batal, detail, inquiry", async () => {
    await m.payments.payments.limits();
    expectReq(0, "GET", "/reference/nominal-limits");
    await m.payments.payments.staticQr("all");
    expectReq(1, "GET", "/qris/static");
    await m.payments.payments.staticQr("o1");
    expectReq(2, "GET", "/qris/static?outletId=o1");
    await m.payments.payments.create(25_000, "meja 3", "o1");
    expectReq(3, "POST", "/qris/dynamic", { amount: 25_000, note: "meja 3", outletId: "o1" });
    await m.payments.payments.create(25_000, undefined, null);
    expectReq(4, "POST", "/qris/dynamic", { amount: 25_000 });
    await m.payments.payments.cancel("pay/1");
    expectReq(5, "POST", "/payments/pay%2F1/cancel");
    await m.payments.payments.detail("pay1");
    expectReq(6, "GET", "/payments/pay1");
    await m.payments.payments.inquiry("pay1");
    expectReq(7, "POST", "/payments/pay1/inquiry");
  });

  it("list: status SUCCESS dan size 20 bawaan; `date` mengisi dateFrom dan dateTo", async () => {
    fetchMock.mockResolvedValue(reply(200, { data: [], meta: { totalPages: 0 } }));
    await m.payments.payments.list({ page: 1 });
    expect(Object.fromEntries(new URLSearchParams(req(0).path.split("?")[1]))).toEqual({ page: "1", size: "20", status: "SUCCESS" });
    await m.payments.payments.list({ page: 2, date: "2026-12-10", outletId: "o1", source: "POS", status: "EXPIRED" });
    expect(Object.fromEntries(new URLSearchParams(req(1).path.split("?")[1]))).toEqual({
      page: "2", size: "20", status: "EXPIRED", dateFrom: "2026-12-10", dateTo: "2026-12-10", outletId: "o1", source: "POS",
    });
    await m.payments.payments.list({ page: 1, dateFrom: "2026-12-01", dateTo: "2026-12-07", date: "2026-12-10" });
    expect(new URLSearchParams(req(2).path.split("?")[1]).get("dateFrom")).toBe("2026-12-01");
  });

  it("PDF QR statis lewat binary dengan Accept application/pdf", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, new Uint8Array([1, 2]), { "Content-Type": "application/pdf" }));
    await expect(m.payments.downloadStaticQrPdf("o1")).resolves.toEqual(new Uint8Array([1, 2]));
    expectReq(0, "GET", "/qris/static/pdf?outletId=o1");
  });

  it("DEFAULT_QRIS_LIMITS Rp1 sampai Rp10.000.000", () => {
    expect(m.payments.DEFAULT_QRIS_LIMITS).toEqual({ min: 1, max: 10_000_000 });
  });

  it("settlements: list (outlet 'all' dibuang), upcoming, detail", async () => {
    await m.settlements.list({});
    expectReq(0, "GET", "/settlements?page=1&size=20");
    await m.settlements.list({ outletId: "all", page: 2, size: 10, status: "FAILED" });
    expectReq(1, "GET", "/settlements?page=2&size=10&status=FAILED");
    await m.settlements.list({ outletId: "o1" });
    expectReq(2, "GET", "/settlements?page=1&size=20&outletId=o1");
    await m.settlements.upcoming("o1");
    expectReq(3, "GET", "/settlements/upcoming?outletId=o1");
    await m.settlements.upcoming(null);
    expectReq(4, "GET", "/settlements/upcoming");
    await m.settlements.detail("STL/1");
    expectReq(5, "GET", "/settlements/STL%2F1");
    await m.settlements.list({ dateFrom: "2026-12-22", dateTo: "2026-12-23" });
    expectReq(6, "GET", "/settlements?page=1&size=20&dateFrom=2026-12-22&dateTo=2026-12-23");
  });
});

describe("notifications, cashiers, outlets, account (real)", () => {
  it("notifikasi: list (unreadOnly), baca satu (PATCH), baca semua (POST)", async () => {
    await m.notifications.list({ page: 1 });
    expectReq(0, "GET", "/notifications?page=1&size=20");
    await m.notifications.list({ page: 2, unreadOnly: true });
    expectReq(1, "GET", "/notifications?page=2&size=20&unreadOnly=true");
    await m.notifications.read("n/1");
    expectReq(2, "PATCH", "/notifications/n%2F1/read");
    await m.notifications.readAll();
    expectReq(3, "POST", "/notifications/read-all");
  });

  it("kasir: daftar per outlet, buat (name + outletId), ubah, pindah, reset password, status, riwayat login", async () => {
    await m.cashiers.list("o1");
    expectReq(0, "GET", "/pos/cashiers?outletId=o1");
    await m.cashiers.list("all");
    expectReq(1, "GET", "/pos/cashiers");
    await m.cashiers.detail("c1");
    expectReq(2, "GET", "/pos/cashiers/c1");
    await m.cashiers.create("Andi", "o1");
    expectReq(3, "POST", "/pos/cashiers", { name: "Andi", outletId: "o1" });
    await m.cashiers.rename("c1", "Budi");
    expectReq(4, "PATCH", "/pos/cashiers/c1", { name: "Budi" });
    await m.cashiers.setDiscountLimit("c1", 15);
    expectReq(5, "PATCH", "/pos/cashiers/c1", { maxDiscountPercent: 15 });
    fetchMock.mock.calls.splice(5, 1);
    await m.cashiers.move("c1", "o2");
    expectReq(5, "PATCH", "/pos/cashiers/c1", { outletId: "o2" });
    await m.cashiers.resetPassword("c1");
    expectReq(6, "POST", "/pos/cashiers/c1/reset-password");
    await m.cashiers.setStatus("c1", false);
    expectReq(7, "PATCH", "/pos/cashiers/c1/status", { active: false });
    await m.cashiers.loginHistory("c1", 3);
    expectReq(8, "GET", "/pos/cashiers/c1/login-history?page=3&size=20");
  });

  it("outlet: list/detail/history/eligible-accounts", async () => {
    await m.outlets.outlets.list();
    expectReq(0, "GET", "/outlets");
    await m.outlets.outlets.list("INACTIVE");
    expectReq(1, "GET", "/outlets?status=INACTIVE");
    await m.outlets.outlets.detail("o1");
    expectReq(2, "GET", "/outlets/o1");
    await m.outlets.outlets.history("o1", 2);
    expectReq(3, "GET", "/outlets/o1/history?page=2&size=20");
    await m.outlets.outlets.eligibleAccounts();
    expectReq(4, "GET", "/outlets/eligible-accounts");
  });

  it("perubahan outlet: request, resend-otp, confirm (OTP), cancel (204)", async () => {
    const change = { type: "DEACTIVATE", outletId: "o2" } as const;
    await m.outlets.outlets.request(change);
    expectReq(0, "POST", "/outlets/changes", change);
    await m.outlets.outlets.resend("ch1");
    expectReq(1, "POST", "/outlets/changes/ch1/resend-otp");
    await m.outlets.outlets.confirm("ch1", "123456");
    expectReq(2, "POST", "/outlets/changes/ch1/confirm", { otp: "123456" });
    fetchMock.mockResolvedValueOnce(reply(204));
    await expect(m.outlets.outlets.cancel("ch1")).resolves.toBeUndefined();
    expectReq(3, "DELETE", "/outlets/changes/ch1");
  });

  it("outletQuery: kosong untuk undefined/null/'all', ter-encode untuk id lain", () => {
    const { outletQuery } = m.outlets;
    expect(outletQuery()).toBe("");
    expect(outletQuery(null)).toBe("");
    expect(outletQuery("all")).toBe("");
    expect(outletQuery("o 1")).toBe("?outletId=o%201");
  });

  it("akun: merchant dan revenue (query outlet)", async () => {
    await m.account.merchant();
    expectReq(0, "GET", "/merchant");
    await m.account.revenue();
    expectReq(1, "GET", "/analytics/revenue");
    await m.account.revenue("o1");
    expectReq(2, "GET", "/analytics/revenue?outletId=o1");
  });
});

describe("kasirSummary (real)", () => {
  const page = (data: object[], totalPages: number, total = data.length) => reply(200, { data, meta: { page: 1, perPage: 20, total, totalPages } });
  const paid = (netTotal: number, method = "QRIS", cashierId: string | null = "c1") => ({ id: `o${netTotal}`, netTotal, method, cashierId });

  it("menjumlahkan semua halaman PAID hari ini dan membaca jumlah PENDING dari meta.total", async () => {
    fetchMock.mockImplementation(async (url) => {
      const query = new URLSearchParams(url.split("?")[1]);
      if (query.get("status") === "PENDING") return page([], 1, 3);
      return query.get("page") === "1" ? page([paid(10_000), paid(5_000, "CASH")], 2) : page([paid(20_000)], 2);
    });
    const result = await m.kasir.kasirSummary("o1");
    expect(result.today).toEqual({ count: 3, amount: 35_000 });
    expect(result.cash).toEqual({ count: 1, amount: 5_000 });
    expect(result.qris).toEqual({ count: 2, amount: 30_000 });
    expect(result.pending).toBe(3);
    const first = new URLSearchParams(req(0).path.split("?")[1]);
    expect(first.get("status")).toBe("PAID");
    expect(first.get("outletId")).toBe("o1");
    expect(first.get("dateFrom")).toBe(first.get("dateTo"));
  });

  it("gagal memuat PENDING -> undefined tanpa menggagalkan ringkasan", async () => {
    fetchMock.mockImplementation(async (url) => {
      if (url.includes("status=PENDING")) return reply(500, { error: { code: "X", message: "x" } });
      return page([paid(7_000)], 1);
    });
    const result = await m.kasir.kasirSummary();
    expect(result).toEqual({ today: { count: 1, amount: 7_000 }, cash: { count: 0, amount: 0 }, qris: { count: 1, amount: 7_000 }, pending: undefined });
  });
});
