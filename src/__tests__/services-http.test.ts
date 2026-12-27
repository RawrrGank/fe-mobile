/**
 * Lapisan HTTP: bearer, 204, envelope `data`, ApiError/FieldError, serta alur 401 -> refresh -> retry
 * di `withSession`. Modul dimuat ulang dalam mode real dengan `fetch` global yang di-stub.
 */
const BASE = "https://api.test";
const OWNER_TOKENS = { accessToken: "access-1", refreshToken: "refresh-1", tokenType: "Bearer", expiresIn: 900 } as const;
const NEW_TOKENS = { accessToken: "access-2", refreshToken: "refresh-2", tokenType: "Bearer", expiresIn: 900 } as const;

type Reply = ReturnType<typeof reply>;
function reply(status: number, body?: unknown, headers: Record<string, string> = {}) {
  const lower = Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (key: string) => lower[key.toLowerCase()] ?? null },
    json: async () => {
      if (body === undefined) throw new SyntaxError("Unexpected end of JSON input");
      return body;
    },
    arrayBuffer: async () => (body as Uint8Array).buffer,
  };
}

function load(env: { base?: string } = { base: "https://api.test/" }) {
  process.env.EXPO_PUBLIC_USE_MOCK = "false";
  if (env.base === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
  else process.env.EXPO_PUBLIC_API_BASE_URL = env.base;
  let loaded!: {
    http: typeof import("@/services/http");
    session: typeof import("@/store/session-store");
    orders: typeof import("@/services/orders").orders;
    auth: typeof import("@/services/auth").auth;
    analytics: typeof import("@/services/analytics").analytics;
    merchantStatus: typeof import("@/store/merchant-status-store");
    errors: typeof import("@/lib/errors");
  };
  jest.isolateModules(() => {
    loaded = {
      http: require("@/services/http"),
      session: require("@/store/session-store"),
      orders: require("@/services/orders").orders,
      auth: require("@/services/auth").auth,
      analytics: require("@/services/analytics").analytics,
      merchantStatus: require("@/store/merchant-status-store"),
      errors: require("@/lib/errors"),
    };
  });
  return loaded;
}

const fetchMock = jest.fn<Promise<Reply>, [string, RequestInit & { headers: Record<string, string> }]>();
const call = (index: number) => fetchMock.mock.calls[index];

beforeEach(() => {
  fetchMock.mockReset();
  (globalThis as { fetch: unknown }).fetch = fetchMock;
});

function signIn(mods: ReturnType<typeof load>, role: "OWNER" | "CASHIER" = "OWNER") {
  mods.session.useAuthStore.setState({ user: { fullName: "Rina", email: "r@x.id", role }, token: { ...OWNER_TOKENS } });
}

describe("http: konfigurasi", () => {
  it("memangkas spasi dan garis miring di akhir base URL dan memakai mode real", () => {
    const { http } = load({ base: "  https://api.test///  " });
    expect(http.apiBaseUrl).toBe(BASE);
    expect(http.useMock).toBe(false);
  });

  it("melempar error bila base URL belum dikonfigurasi, tanpa memanggil fetch", async () => {
    const { http } = load({ base: undefined });
    await expect(http.http("/x")).rejects.toThrow("URL API belum dikonfigurasi.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mode mock aktif secara bawaan dan dimatikan oleh EXPO_PUBLIC_USE_MOCK=false", () => {
    delete process.env.EXPO_PUBLIC_USE_MOCK;
    let mod!: typeof import("@/services/http");
    jest.isolateModules(() => { mod = require("@/services/http"); });
    expect(mod.useMock).toBe(true);
  });
});

describe("http: request dan respons", () => {
  it("mengirim bearer, Accept JSON, dan menggabungkan base URL dengan path", async () => {
    const { http } = load();
    fetchMock.mockResolvedValue(reply(200, { ok: true }));
    await http.http("/pos/orders", { token: "tok" });
    const [url, init] = call(0);
    expect(url).toBe(`${BASE}/pos/orders`);
    expect(init.headers).toEqual({ Accept: "application/json" , Authorization: "Bearer tok" });
    expect(init.body).toBeUndefined();
  });

  it("tanpa token tidak ada header Authorization; body dikirim sebagai JSON dengan Content-Type", async () => {
    const { http } = load();
    fetchMock.mockResolvedValue(reply(200, { ok: true }));
    await http.http("/auth/login", { method: "POST", body: { a: 1 } });
    const [, init] = call(0);
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBeUndefined();
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
  });

  it("respons 204 menghasilkan undefined tanpa membaca body", async () => {
    const { http } = load();
    const response = reply(204);
    const json = jest.spyOn(response, "json");
    fetchMock.mockResolvedValue(response);
    await expect(http.http("/auth/logout-all", { method: "POST", token: "t" })).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });

  it("data() membuka envelope `data`", async () => {
    const { http } = load();
    fetchMock.mockResolvedValue(reply(200, { data: { id: "o1" } }));
    await expect(http.data("/x")).resolves.toEqual({ id: "o1" });
  });

  it("data() gagal bila envelope tanpa `data`, dan http() gagal bila body bukan JSON", async () => {
    const { http } = load();
    fetchMock.mockResolvedValueOnce(reply(200, { meta: {} }));
    await expect(http.data("/x")).rejects.toThrow("Data respons API tidak tersedia.");
    fetchMock.mockResolvedValueOnce(reply(200));
    await expect(http.http("/x")).rejects.toThrow("Respons API tidak valid.");
  });

  it("data() pada 204 gagal karena tidak ada data", async () => {
    const { http } = load();
    fetchMock.mockResolvedValue(reply(204));
    await expect(http.data("/x")).rejects.toThrow("Data respons API tidak tersedia.");
  });

  it("form dikirim lewat expo fetch, bukan fetch global", async () => {
    const expoFetch = jest.fn(async () => reply(200, { data: { id: "img" } }));
    jest.doMock("expo/fetch", () => ({ fetch: expoFetch }));
    try {
      const { http } = load();
      const form = new FormData();
      await http.data("/upload", { method: "POST", form, token: "t" });
      expect(expoFetch).toHaveBeenCalledTimes(1);
      expect(fetchMock).not.toHaveBeenCalled();
      const init = (expoFetch.mock.calls[0] as unknown as [string, { body: unknown; headers: Record<string, string> }])[1];
      expect(init.body).toBe(form);
      expect(init.headers["Content-Type"]).toBeUndefined();
    } finally {
      jest.dontMock("expo/fetch");
    }
  });
});

describe("http: gagal terhubung", () => {
  it("menyembunyikan pesan asli dan tidak menjadi ApiError", async () => {
    const mods = load();
    fetchMock.mockRejectedValueOnce(new TypeError('Unable to resolve host "api.test"'));
    const failure = await mods.http.http("/x").catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(mods.http.NetworkError);
    // Alur Pindai QR menganggap galat selain ApiError sebagai hasil yang belum pasti.
    expect(failure).not.toBeInstanceOf(mods.http.ApiError);
    expect(mods.errors.errorMessage(failure)).toBe("Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.");
  });

  it("pembatalan (AbortError) diteruskan apa adanya", async () => {
    const mods = load();
    const abort = Object.assign(new Error("Aborted"), { name: "AbortError" });
    fetchMock.mockRejectedValueOnce(abort);
    await expect(mods.http.http("/x")).rejects.toBe(abort);
  });
});

describe("http: ApiError", () => {
  it("memetakan status, code, details (FieldError), requestId dari body, dan Retry-After", async () => {
    const { http } = load();
    const details = [{ field: "email", code: "INVALID_FORMAT", message: "Format email tidak valid." }];
    fetchMock.mockResolvedValue(reply(422, { error: { code: "VALIDATION_ERROR", message: "Data tidak valid.", details, requestId: "req-body" } },
      { "Retry-After": "30", "X-Request-Id": "req-header" }));
    const error = await http.http("/auth/register", { method: "POST", body: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(http.ApiError);
    expect(error).toMatchObject({ name: "ApiError", status: 422, code: "VALIDATION_ERROR", message: "Data tidak valid.", details, requestId: "req-body", retryAfterSeconds: 30 });
  });

  it("memakai X-Request-Id dan pesan bawaan bila body error tidak ada; Retry-After non-angka diabaikan", async () => {
    const { http } = load();
    fetchMock.mockResolvedValue(reply(502, undefined, { "X-Request-Id": "req-h", "Retry-After": "Wed, 21 Oct 2026" }));
    const error = await http.http("/x").catch((e) => e);
    expect(error).toMatchObject({ status: 502, message: "Permintaan gagal (HTTP 502).", requestId: "req-h", code: undefined, retryAfterSeconds: undefined });
  });

  it("fieldErrors mengubah details menjadi peta field -> pesan pertama", async () => {
    const { http, errors } = load();
    fetchMock.mockResolvedValue(reply(422, { error: { details: [
      { field: "phone", code: "A", message: "Pertama" }, { field: "phone", code: "B", message: "Kedua" }, { field: "name", code: "C", message: "Nama" },
    ] } }));
    const error = await http.http("/x").catch((e) => e);
    expect(errors.fieldErrors(error)).toEqual({ phone: "Pertama", name: "Nama" });
  });
});

describe("binary", () => {
  it("mengembalikan Uint8Array bila Content-Type sesuai", async () => {
    const mods = load();
    signIn(mods);
    fetchMock.mockResolvedValue(reply(200, new Uint8Array([1, 2, 3]), { "Content-Type": "application/pdf; charset=binary" }));
    const bytes = await mods.analytics.exportRecap("2026-12", "pdf");
    expect(Array.from(bytes)).toEqual([1, 2, 3]);
    expect(call(0)[1].headers.Accept).toBe("application/pdf");
  });

  it("menolak bila Content-Type tidak sesuai format yang diminta", async () => {
    const mods = load();
    signIn(mods);
    fetchMock.mockResolvedValue(reply(200, new Uint8Array([1]), { "Content-Type": "text/html" }));
    await expect(mods.analytics.exportRecap("2026-12", "csv")).rejects.toThrow("Format berkas tidak sesuai.");
  });
});

describe("withSession: 401 -> refresh -> retry", () => {
  const order = { data: { id: "ord-1" } };

  it("tanpa sesi gagal sebelum memanggil jaringan", async () => {
    const mods = load();
    await expect(mods.orders.detail("ord-1")).rejects.toThrow("Silakan masuk kembali.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("401 -> refresh berhasil -> retry satu kali dengan token baru dan menyimpan token", async () => {
    const mods = load();
    signIn(mods);
    fetchMock
      .mockResolvedValueOnce(reply(401, { error: { code: "TOKEN_EXPIRED", message: "Kedaluwarsa" } }))
      .mockResolvedValueOnce(reply(200, { data: NEW_TOKENS }))
      .mockResolvedValueOnce(reply(200, order));
    await expect(mods.orders.detail("ord-1")).resolves.toEqual({ id: "ord-1" });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(call(0)[1].headers.Authorization).toBe("Bearer access-1");
    expect(call(1)[0]).toBe(`${BASE}/auth/refresh`);
    expect(JSON.parse(call(1)[1].body as string)).toEqual({ refreshToken: "refresh-1" });
    expect(call(1)[1].headers.Authorization).toBeUndefined();
    expect(call(2)[0]).toBe(`${BASE}/pos/orders/ord-1`);
    expect(call(2)[1].headers.Authorization).toBe("Bearer access-2");
    expect(mods.session.useAuthStore.getState().token).toEqual(NEW_TOKENS);
  });

  it("retry hanya satu kali: 401 kedua dilempar apa adanya tanpa refresh lagi", async () => {
    const mods = load();
    signIn(mods);
    fetchMock
      .mockResolvedValueOnce(reply(401, { error: { code: "X", message: "x" } }))
      .mockResolvedValueOnce(reply(200, { data: NEW_TOKENS }))
      .mockResolvedValueOnce(reply(401, { error: { code: "X", message: "x" } }));
    await expect(mods.orders.detail("ord-1")).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("beberapa request 401 bersamaan hanya memicu satu refresh", async () => {
    const mods = load();
    signIn(mods);
    fetchMock.mockImplementation(async (url, init) => {
      if (url.endsWith("/auth/refresh")) return reply(200, { data: NEW_TOKENS });
      return init.headers.Authorization === "Bearer access-2" ? reply(200, order) : reply(401, { error: { code: "X", message: "x" } });
    });
    await Promise.all([mods.orders.detail("a"), mods.orders.detail("b"), mods.orders.detail("c")]);
    const refreshes = fetchMock.mock.calls.filter(([url]) => url.endsWith("/auth/refresh"));
    expect(refreshes).toHaveLength(1);
  });

  it("refresh ditolak (REFRESH_TOKEN_INVALID) -> logout dan pesan sesi berakhir; request awal tidak diulang", async () => {
    const mods = load();
    signIn(mods);
    fetchMock
      .mockResolvedValueOnce(reply(401, { error: { code: "TOKEN_EXPIRED", message: "x" } }))
      .mockResolvedValueOnce(reply(401, { error: { code: "REFRESH_TOKEN_INVALID", message: "Token tidak valid" } }));
    await expect(mods.orders.detail("ord-1")).rejects.toThrow("Sesi berakhir. Silakan masuk kembali.");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const state = mods.session.useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
  });

  it("pesan sesi berakhir untuk CASHIER menyebut perangkat lain", async () => {
    const mods = load();
    signIn(mods, "CASHIER");
    fetchMock
      .mockResolvedValueOnce(reply(401, { error: { code: "X", message: "x" } }))
      .mockResolvedValueOnce(reply(401, { error: { code: "REFRESH_TOKEN_INVALID", message: "x" } }));
    await expect(mods.orders.detail("ord-1")).rejects.toThrow(/perangkat lain/);
    expect(mods.session.useAuthStore.getState().user).toBeNull();
  });

  it("refresh gagal karena server (500) tidak melakukan logout dan melempar error aslinya", async () => {
    const mods = load();
    signIn(mods);
    fetchMock
      .mockResolvedValueOnce(reply(401, { error: { code: "X", message: "x" } }))
      .mockResolvedValueOnce(reply(500, { error: { code: "INTERNAL", message: "Server error" } }));
    await expect(mods.orders.detail("ord-1")).rejects.toMatchObject({ status: 500 });
    expect(mods.session.useAuthStore.getState().token).toEqual(OWNER_TOKENS);
  });

  it("error non-401 tidak memicu refresh", async () => {
    const mods = load();
    signIn(mods);
    fetchMock.mockResolvedValue(reply(404, { error: { code: "NOT_FOUND", message: "Order tidak ditemukan." } }));
    await expect(mods.orders.detail("x")).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("MERCHANT_SUSPENDED pada OWNER menandai merchant SUSPENDED; tulis berikutnya ditolak tanpa jaringan", async () => {
    const mods = load();
    signIn(mods);
    fetchMock.mockResolvedValueOnce(reply(403, { error: { code: "MERCHANT_SUSPENDED", message: "Ditangguhkan" } }));
    await expect(mods.orders.detail("ord-1")).rejects.toMatchObject({ code: "MERCHANT_SUSPENDED" });
    expect(mods.merchantStatus.useMerchantStatus.getState().status).toBe("SUSPENDED");

    fetchMock.mockClear();
    await expect(mods.orders.cancel("ord-1")).rejects.toMatchObject({ status: 403, code: "MERCHANT_SUSPENDED" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("CASHIER dengan 403 OUTLET_INACTIVE dikeluarkan dari sesi", async () => {
    const mods = load();
    signIn(mods, "CASHIER");
    fetchMock.mockResolvedValueOnce(reply(403, { error: { code: "OUTLET_INACTIVE", message: "Outlet tidak aktif" } }));
    await expect(mods.orders.detail("ord-1")).rejects.toMatchObject({ code: "OUTLET_INACTIVE" });
    expect(mods.session.useAuthStore.getState().user).toBeNull();
  });
});
