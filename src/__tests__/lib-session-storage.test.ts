
const KEY = "wondr-refresh-token";

function load(opts: { useMock: boolean; apiBaseUrl: string; os: string }) {
  jest.resetModules();
  jest.doMock("@/services/http", () => ({ useMock: opts.useMock, apiBaseUrl: opts.apiBaseUrl }));
  jest.doMock("react-native", () => ({ Platform: { OS: opts.os } }));
  const store = require("expo-secure-store");
  const mod = require("@/lib/session-storage");
  return { store, mod } as { store: Record<string, jest.Mock>; mod: typeof import("@/lib/session-storage") };
}

const real = { useMock: false, apiBaseUrl: "https://api.test", os: "ios" };

describe("session-storage", () => {
  it("canRestoreSession false saat mock, tanpa URL, atau di web", () => {
    expect(load({ ...real, useMock: true }).mod.canRestoreSession).toBe(false);
    expect(load({ ...real, apiBaseUrl: "" }).mod.canRestoreSession).toBe(false);
    expect(load({ ...real, os: "web" }).mod.canRestoreSession).toBe(false);
    expect(load(real).mod.canRestoreSession).toBe(true);
    expect(load({ ...real, os: "android" }).mod.canRestoreSession).toBe(true);
  });

  it("tidak menyentuh secure-store bila tidak bisa memulihkan sesi", async () => {
    const { store, mod } = load({ ...real, useMock: true });
    await mod.writeRefreshToken("abc");
    expect(await mod.readRefreshToken()).toBeNull();
    expect(store.setItemAsync).not.toHaveBeenCalled();
    expect(store.getItemAsync).not.toHaveBeenCalled();
  });

  it("menulis token beserta apiBaseUrl dan menghapus saat null", async () => {
    const { store, mod } = load(real);
    await mod.writeRefreshToken("rt-1");
    expect(store.setItemAsync).toHaveBeenCalledWith(KEY,
      JSON.stringify({ state: { apiBaseUrl: "https://api.test", refreshToken: "rt-1" }, version: 1 }));
    await mod.writeRefreshToken(null);
    expect(store.deleteItemAsync).toHaveBeenCalledWith(KEY);
  });

  it("membaca token format lama yang cocok dengan apiBaseUrl", async () => {
    const { store, mod } = load(real);
    store.getItemAsync.mockResolvedValueOnce(JSON.stringify({ apiBaseUrl: "https://api.test", refreshToken: "rt-2" }));
    expect(await mod.readRefreshToken()).toBe("rt-2");
  });

  it("menolak token milik apiBaseUrl lain atau bentuk tidak valid", async () => {
    const { store, mod } = load(real);
    store.getItemAsync.mockResolvedValueOnce(JSON.stringify({ apiBaseUrl: "https://lain", refreshToken: "x" }));
    expect(await mod.readRefreshToken()).toBeNull();
    store.getItemAsync.mockResolvedValueOnce(JSON.stringify({ apiBaseUrl: "https://api.test", refreshToken: 5 }));
    expect(await mod.readRefreshToken()).toBeNull();
    store.getItemAsync.mockResolvedValueOnce("null");
    expect(await mod.readRefreshToken()).toBeNull();
    store.getItemAsync.mockResolvedValueOnce(null);
    expect(await mod.readRefreshToken()).toBeNull();
  });

  it("menjalankan penulisan secara berurutan agar logout tidak tertimpa", async () => {
    const { store, mod } = load(real);
    const order: string[] = [];
    let release!: () => void;
    store.setItemAsync.mockImplementationOnce(() => new Promise<void>((r) => { release = () => { order.push("set"); r(); }; }));
    store.deleteItemAsync.mockImplementationOnce(async () => { order.push("delete"); });
    const a = mod.writeRefreshToken("rt");
    const b = mod.writeRefreshToken(null);
    await Promise.resolve();
    expect(store.deleteItemAsync).not.toHaveBeenCalled();
    await new Promise((r) => setImmediate(r));
    release();
    await Promise.all([a, b]);
    expect(order).toEqual(["set", "delete"]);
  });

  it("rantai penulisan tetap jalan setelah satu penulisan gagal", async () => {
    const { store, mod } = load(real);
    store.setItemAsync.mockRejectedValueOnce(new Error("disk"));
    await expect(mod.writeRefreshToken("a")).rejects.toThrow("disk");
    await mod.writeRefreshToken(null);
    expect(store.deleteItemAsync).toHaveBeenCalledTimes(1);
  });
});

describe("session-storage: simpanan rusak dan format persist", () => {
  it("nilai rusak dihapus lalu dianggap tidak ada sesi", async () => {
    const { store, mod } = load(real);
    store.getItemAsync.mockResolvedValueOnce("{rusak");
    expect(await mod.readRefreshToken()).toBeNull();
    expect(store.deleteItemAsync).toHaveBeenCalledWith(KEY);
  });

  it("gagal membaca keystore tidak melempar", async () => {
    const { store, mod } = load(real);
    store.getItemAsync.mockRejectedValueOnce(new Error("decrypt"));
    expect(await mod.readRefreshToken()).toBeNull();
  });

  it("membaca kembali token yang ditulis persist", async () => {
    const { store, mod } = load(real);
    await mod.writeRefreshToken("rt-9");
    store.getItemAsync.mockResolvedValueOnce(store.setItemAsync.mock.calls[0][1]);
    expect(await mod.readRefreshToken()).toBe("rt-9");
  });
});
