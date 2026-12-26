import { queryClient, queryKeys } from "@/lib/query-client";
import { expoSecureAdapter } from "@/lib/session-storage";
import { auth, type Tokens } from "@/services/auth";
import { ApiError } from "@/services/http";
import { useCart } from "@/store/cart-store";
import { useInAppBanner } from "@/store/in-app-banner-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOnboarding } from "@/store/onboarding-store";
import { useOutletStore } from "@/store/outlet-store";
import { isCashier, restoreSession, useAuthStore, withMerchantWrite, withSession } from "@/store/session-store";

jest.mock("@/lib/session-storage", () => ({
  expoSecureAdapter: { getItem: jest.fn(async () => null), setItem: jest.fn(async () => undefined), removeItem: jest.fn(async () => undefined) },
  canRestoreSession: true,
}));
jest.mock("@/services/auth", () => ({
  auth: { refresh: jest.fn(), me: jest.fn() },
}));

const tokens = (n: number): Tokens => ({ accessToken: `a${n}`, refreshToken: `r${n}`, tokenType: "Bearer", expiresIn: 900 });
const owner = { id: "u1", fullName: "Budi", email: "b@x.id", role: "OWNER" as const };
const cashier = { id: "c1", fullName: "Sari", email: "", role: "CASHIER" as const };

const refresh = auth.refresh as jest.Mock;
const me = auth.me as jest.Mock;
const write = expoSecureAdapter.setItem as jest.Mock;
/** Token yang tertulis pada penulisan terakhir (`partialize`: hanya token dan user). */
const persisted = () => JSON.parse(write.mock.calls.at(-1)![1]).state;
/** Sesi hasil hidrasi: ada di store, belum diperiksa server pada peluncuran ini. */
const hydrated = (refreshToken = "r0") => useAuthStore.setState({ token: { ...tokens(0), refreshToken }, user: null });

beforeEach(async () => {
  jest.clearAllMocks();
  write.mockResolvedValue(undefined);
  await useAuthStore.getState().logout();
  useInAppBanner.setState({ current: undefined });
  useOnboarding.getState().reset();
  jest.clearAllMocks();
});

describe("session-store: login/logout/update", () => {
  it("login menyimpan user dengan peran default OWNER dan menulis refresh token", async () => {
    await useAuthStore.getState().login({ fullName: "Budi", email: "b@x.id" }, tokens(1));
    expect(useAuthStore.getState().user).toEqual({ role: "OWNER", fullName: "Budi", email: "b@x.id" });
    expect(useAuthStore.getState().token).toEqual(tokens(1));
    expect(persisted()).toEqual({ token: tokens(1), user: { role: "OWNER", fullName: "Budi", email: "b@x.id" } });
  });

  it("login tanpa token menyimpan token kosong", async () => {
    await useAuthStore.getState().login(cashier);
    expect(persisted().token).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user?.role).toBe("CASHIER");
  });

  it("login baru selesai setelah sesi tertulis", async () => {
    let done!: () => void;
    write.mockReturnValueOnce(new Promise<void>((r) => { done = r; }));
    let finished = false;
    const p = useAuthStore.getState().login(owner, tokens(1)).then(() => { finished = true; });
    await Promise.resolve();
    expect(finished).toBe(false);
    done();
    await p;
    expect(finished).toBe(true);
  });

  it("update menggabungkan patch ke user", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    useAuthStore.getState().update({ fullName: "Budi S." });
    expect(useAuthStore.getState().user).toMatchObject({ fullName: "Budi S.", email: "b@x.id" });
  });

  it("update tanpa user tidak melakukan apa-apa", () => {
    useAuthStore.getState().update({ fullName: "X" });
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("logout membersihkan status merchant, outlet, keranjang, cache, dan token", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    useMerchantStatus.setState({ status: "ACTIVE", businessName: "Toko" });
    useOutletStore.getState().select("o1");
    useCart.getState().add({ productId: "p", name: "n", price: 1 });
    queryClient.setQueryData(queryKeys.home(null), { x: 1 });

    await useAuthStore.getState().logout();

    expect(useMerchantStatus.getState()).toEqual({ status: undefined, businessName: undefined });
    expect(useOutletStore.getState().selectedOutletId).toBeNull();
    expect(useCart.getState().items).toEqual([]);
    expect(queryClient.getQueryData(queryKeys.home(null))).toBeUndefined();
    expect(persisted()).toEqual({ token: null, user: null });
  });

  it("isCashier hanya benar untuk peran CASHIER", () => {
    expect(isCashier(null)).toBe(false);
    expect(isCashier({ ...owner })).toBe(false);
    expect(isCashier({ ...cashier })).toBe(true);
  });
});

describe("session-store: restoreSession", () => {
  const profile = { id: "u1", role: "OWNER", name: "Budi", email: "b@x.id", phone: "+6281234", merchantId: "m1", isActive: true };

  it("tidak melakukan apa-apa bila sudah login", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    jest.clearAllMocks();
    await restoreSession();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("berhenti diam-diam bila tidak ada refresh token", async () => {
    await restoreSession();
    expect(refresh).not.toHaveBeenCalled();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("memulihkan owner: menyimpan token baru, mengisi onboarding, dan user", async () => {
    hydrated();
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue(profile);
    await restoreSession();
    expect(refresh).toHaveBeenCalledWith("r0", expect.any(AbortSignal));
    expect(write.mock.calls.some(([, value]) => value.includes('"r2"'))).toBe(true);
    expect(useOnboarding.getState().email).toBe("b@x.id");
    expect(useOnboarding.getState().phone).toBe("81234");
    expect(useAuthStore.getState().token).toEqual(tokens(2));
    expect(useAuthStore.getState().user).toMatchObject({ id: "u1", role: "OWNER", fullName: "Budi", merchantAccess: true });
  });

  it("owner tanpa merchantId mendapat merchantAccess false", async () => {
    hydrated();
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue({ ...profile, merchantId: null });
    await restoreSession();
    expect(useAuthStore.getState().user?.merchantAccess).toBe(false);
  });

  it("memulihkan kasir tanpa menyentuh onboarding dan tanpa merchantAccess", async () => {
    hydrated();
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue({ id: "c1", role: "CASHIER", name: "Sari", username: "sari", outlet: { id: "o1", name: "Cabang" }, mustChangePassword: true });
    await restoreSession();
    expect(useOnboarding.getState().email).toBe("");
    expect(useAuthStore.getState().user).toMatchObject({ role: "CASHIER", email: "", username: "sari", merchantAccess: undefined, mustChangePassword: true });
  });

  it("menghapus token bila akun nonaktif atau peran tidak didukung", async () => {
    hydrated();
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue({ ...profile, isActive: false });
    await restoreSession();
    expect(persisted().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();

    hydrated();
    me.mockResolvedValue({ ...profile, role: "SUPER_ADMIN" });
    await restoreSession();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("menghapus token bila server menolak sesi", async () => {
    hydrated();
    for (const err of [new ApiError(401, "x"), new ApiError(400, "x", "REFRESH_TOKEN_INVALID"),
      new ApiError(403, "x", "ACCOUNT_INACTIVE"), new ApiError(403, "x", "OUTLET_INACTIVE")]) {
      hydrated();
      write.mockClear();
      refresh.mockRejectedValueOnce(err);
      await expect(restoreSession()).resolves.toBeUndefined();
      expect(persisted().token).toBeNull();
    }
  });

  it("melempar ulang error jaringan dan tidak menghapus token", async () => {
    hydrated();
    refresh.mockRejectedValue(new Error("offline"));
    write.mockClear();
    await expect(restoreSession()).rejects.toThrow("offline");
    expect(write).not.toHaveBeenCalled();
    expect(useAuthStore.getState().token?.refreshToken).toBe("r0");
  });

  it("panggilan bersamaan berbagi satu proses pemulihan", async () => {
    hydrated();
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue(profile);
    await Promise.all([restoreSession(), restoreSession()]);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("membatalkan permintaan setelah 12 detik", async () => {
    jest.useFakeTimers();
    hydrated();
    let signal!: AbortSignal;
    refresh.mockImplementation((_t: string, s: AbortSignal) => {
      signal = s;
      return new Promise((_res, rej) => s.addEventListener("abort", () => rej(new Error("aborted"))));
    });
    const p = restoreSession();
    const assertion = expect(p).rejects.toThrow("aborted");
    await jest.advanceTimersByTimeAsync(11_999);
    expect(signal.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    await assertion;
    jest.useRealTimers();
  });
});

describe("session-store: withSession", () => {
  it("menolak bila belum login", async () => {
    await expect(withSession(async () => 1)).rejects.toThrow("Silakan masuk kembali.");
  });

  it("memanggil request dengan access token", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    const req = jest.fn(async (t: string) => t);
    await expect(withSession(req)).resolves.toBe("a1");
  });

  it("error non-401 dilempar tanpa refresh", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    await expect(withSession(async () => { throw new ApiError(500, "boom"); })).rejects.toThrow("boom");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("401 memicu refresh, menyimpan token baru, lalu mengulang request", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    refresh.mockResolvedValue(tokens(2));
    const req = jest.fn(async (t: string) => { if (t === "a1") throw new ApiError(401, "exp"); return t; });
    await expect(withSession(req)).resolves.toBe("a2");
    expect(persisted().token).toEqual(tokens(2));
    expect(useAuthStore.getState().token).toEqual(tokens(2));
  });

  it("beberapa request 401 bersamaan hanya melakukan satu refresh", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    refresh.mockResolvedValue(tokens(2));
    const req = async (t: string) => { if (t === "a1") throw new ApiError(401, "exp"); return t; };
    const results = await Promise.all([withSession(req), withSession(req), withSession(req)]);
    expect(results).toEqual(["a2", "a2", "a2"]);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("refresh ditolak: logout dan pesan sesuai peran owner", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    refresh.mockRejectedValue(new ApiError(401, "x"));
    await expect(withSession(async () => { throw new ApiError(401, "exp"); })).rejects.toThrow("Sesi berakhir. Silakan masuk kembali.");
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("refresh ditolak: pesan kasir menyebut perangkat lain", async () => {
    await useAuthStore.getState().login(cashier, tokens(1));
    refresh.mockRejectedValue(new ApiError(401, "x"));
    await expect(withSession(async () => { throw new ApiError(401, "exp"); })).rejects.toThrow(/perangkat lain/);
  });

  it("refresh gagal karena jaringan: error dilempar dan sesi tetap", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    refresh.mockRejectedValue(new Error("offline"));
    await expect(withSession(async () => { throw new ApiError(401, "exp"); })).rejects.toThrow("offline");
    expect(useAuthStore.getState().user).not.toBeNull();
  });

  it("memakai token terbaru bila sudah diganti saat request berjalan", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    const req = jest.fn(async (t: string) => {
      if (t === "a1") { useAuthStore.setState({ token: tokens(5) }); throw new ApiError(401, "exp"); }
      return t;
    });
    await expect(withSession(req)).resolves.toBe("a5");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("sesi berubah (logout) saat request 401: error sesi berakhir", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    const req = async () => { await useAuthStore.getState().logout(); throw new ApiError(401, "exp"); };
    await expect(withSession(req)).rejects.toThrow("Sesi telah berakhir.");
  });

  it("MERCHANT_SUSPENDED pada owner menandai merchant ditangguhkan", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    await expect(withSession(async () => { throw new ApiError(403, "x", "MERCHANT_SUSPENDED"); })).rejects.toBeInstanceOf(ApiError);
    expect(useMerchantStatus.getState().status).toBe("SUSPENDED");
  });

  it("MERCHANT_SUSPENDED pada kasir tidak mengubah status merchant", async () => {
    await useAuthStore.getState().login(cashier, tokens(1));
    await expect(withSession(async () => { throw new ApiError(403, "x", "MERCHANT_SUSPENDED"); })).rejects.toBeDefined();
    expect(useMerchantStatus.getState().status).toBeUndefined();
  });

  it("OUTLET_INACTIVE (403) pada kasir: logout dan banner peringatan", async () => {
    await useAuthStore.getState().login(cashier, tokens(1));
    await expect(withSession(async () => { throw new ApiError(403, "x", "OUTLET_INACTIVE"); })).rejects.toBeInstanceOf(ApiError);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useInAppBanner.getState().current).toMatchObject({ title: "Outlet tidak aktif", tone: "warning" });
  });
});

describe("session-store: withMerchantWrite", () => {
  it("menolak tulis untuk owner yang ditangguhkan", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    useMerchantStatus.setState({ status: "SUSPENDED" });
    const req = jest.fn();
    await expect(withMerchantWrite(req)).rejects.toMatchObject({ status: 403, code: "MERCHANT_SUSPENDED" });
    expect(req).not.toHaveBeenCalled();
  });

  it("meneruskan ke withSession bila merchant aktif", async () => {
    await useAuthStore.getState().login(owner, tokens(1));
    useMerchantStatus.setState({ status: "ACTIVE" });
    await expect(withMerchantWrite(async (t) => t)).resolves.toBe("a1");
  });

  it("kasir tidak terkena blokir status merchant", async () => {
    await useAuthStore.getState().login(cashier, tokens(1));
    useMerchantStatus.setState({ status: "SUSPENDED" });
    await expect(withMerchantWrite(async (t) => t)).resolves.toBe("a1");
  });
});
