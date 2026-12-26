
const KEY = "wondr-auth-secure";
const OLD = "wondr-refresh-token";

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

  const session = (refreshToken: string | null) =>
    JSON.stringify({ state: { token: refreshToken ? { refreshToken } : null, user: null }, version: 0 });
  const saved = (refreshToken: string, url = real.apiBaseUrl) => JSON.stringify({ ...JSON.parse(session(refreshToken)), apiBaseUrl: url });

  it("demo dan web tidak menyentuh secure-store", async () => {
    const { store, mod } = load({ ...real, useMock: true });
    await mod.expoSecureAdapter.setItem(KEY, session("abc"));
    expect(await mod.expoSecureAdapter.getItem(KEY)).toBeNull();
    expect(store.setItemAsync).not.toHaveBeenCalled();
    expect(store.getItemAsync).not.toHaveBeenCalled();
  });

  it("menyimpan sesi beserta apiBaseUrl dan menghapusnya saat token kosong", async () => {
    const { store, mod } = load(real);
    await mod.expoSecureAdapter.setItem(KEY, session("rt-1"));
    expect(store.setItemAsync).toHaveBeenCalledWith(KEY, saved("rt-1"));
    await mod.expoSecureAdapter.setItem(KEY, session(null));
    expect(store.deleteItemAsync).toHaveBeenCalledWith(KEY);
  });

  it("hanya membaca sesi milik apiBaseUrl yang sama", async () => {
    const { store, mod } = load(real);
    store.getItemAsync.mockResolvedValueOnce(saved("rt-2"));
    expect(await mod.expoSecureAdapter.getItem(KEY)).toBe(saved("rt-2"));
    store.getItemAsync.mockResolvedValueOnce(saved("x", "https://lain"));
    expect(await mod.expoSecureAdapter.getItem(KEY)).toBeNull();
  });

  it("memindahkan token lama lalu menghapus key lama setelah tersimpan", async () => {
    for (const old of [{ apiBaseUrl: real.apiBaseUrl, refreshToken: "lama" }, { state: { apiBaseUrl: real.apiBaseUrl, refreshToken: "lama" }, version: 1 }]) {
      const { store, mod } = load(real);
      store.getItemAsync.mockImplementation(async (key: string) => (key === OLD ? JSON.stringify(old) : null));
      const value = await mod.expoSecureAdapter.getItem(KEY);
      expect(JSON.parse(value!).state).toEqual({ token: { refreshToken: "lama" }, user: null });
      await mod.expoSecureAdapter.setItem(KEY, value!);
      expect(store.deleteItemAsync).toHaveBeenCalledWith(OLD);
    }
  });

  it("gagal baca sesaat tidak menghapus sesi tersimpan saat hidrasi", async () => {
    const { store, mod } = load(real);
    store.getItemAsync.mockRejectedValue(new Error("decrypt"));
    expect(await mod.expoSecureAdapter.getItem(KEY)).toBeNull();
    await mod.expoSecureAdapter.setItem(KEY, session(null));
    expect(store.deleteItemAsync).not.toHaveBeenCalled();
  });

  it("nilai rusak dihapus lalu dianggap tidak ada sesi", async () => {
    const { store, mod } = load(real);
    store.getItemAsync.mockResolvedValueOnce("{rusak");
    expect(await mod.expoSecureAdapter.getItem(KEY)).toBeNull();
    expect(store.deleteItemAsync).toHaveBeenCalledWith(KEY);
  });

  it("menjalankan penulisan secara berurutan agar logout tidak tertimpa", async () => {
    const { store, mod } = load(real);
    const order: string[] = [];
    let release!: () => void;
    store.setItemAsync.mockImplementationOnce(() => new Promise<void>((r) => { release = () => { order.push("set"); r(); }; }));
    store.deleteItemAsync.mockImplementationOnce(async () => { order.push("delete"); });
    const a = mod.expoSecureAdapter.setItem(KEY, session("rt"));
    const b = mod.expoSecureAdapter.setItem(KEY, session(null));
    await new Promise((r) => setImmediate(r));
    expect(store.deleteItemAsync).not.toHaveBeenCalled();
    release();
    await Promise.all([a, b]);
    expect(order).toEqual(["set", "delete"]);
  });

  it("gagal menyimpan tidak melempar, agar login dan refresh tetap jalan", async () => {
    const { store, mod } = load(real);
    store.setItemAsync.mockRejectedValueOnce(new Error("disk"));
    await expect(mod.expoSecureAdapter.setItem(KEY, session("rt"))).resolves.toBeUndefined();
  });
});
