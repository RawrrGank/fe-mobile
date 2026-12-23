import { queryClient, queryKeys } from "@/lib/query-client";
import { readRefreshToken, writeRefreshToken } from "@/lib/session-storage";
import { auth, type Tokens } from "@/services/auth";
import { ApiError } from "@/services/http";
import { useCart } from "@/store/cart-store";
import { useInAppBanner } from "@/store/in-app-banner-store";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOnboarding } from "@/store/onboarding-store";
import { useOutletStore } from "@/store/outlet-store";
import { isCashier, restoreSession, useSession, withMerchantWrite, withSession } from "@/store/session-store";

jest.mock("@/lib/session-storage", () => ({
  readRefreshToken: jest.fn(async () => null),
  writeRefreshToken: jest.fn(async () => undefined),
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
const read = readRefreshToken as jest.Mock;
const write = writeRefreshToken as jest.Mock;

beforeEach(async () => {
  jest.clearAllMocks();
  read.mockResolvedValue(null);
  write.mockResolvedValue(undefined);
  await useSession.getState().logout();
  useInAppBanner.setState({ current: undefined });
  useOnboarding.getState().reset();
  jest.clearAllMocks();
});

describe("session-store: login/logout/update", () => {
  it("login menyimpan user dengan peran default OWNER dan menulis refresh token", async () => {
    await useSession.getState().login({ fullName: "Budi", email: "b@x.id" }, tokens(1));
    expect(useSession.getState().user).toEqual({ role: "OWNER", fullName: "Budi", email: "b@x.id" });
    expect(useSession.getState().tokens).toEqual(tokens(1));
    expect(write).toHaveBeenCalledWith("r1");
  });

  it("login tanpa token menghapus token tersimpan", async () => {
    await useSession.getState().login(cashier);
    expect(write).toHaveBeenCalledWith(null);
    expect(useSession.getState().tokens).toBeNull();
    expect(useSession.getState().user?.role).toBe("CASHIER");
  });

  it("login menunggu penulisan token selesai sebelum mengisi state", async () => {
    let done!: () => void;
    write.mockReturnValueOnce(new Promise<void>((r) => { done = r; }));
    const p = useSession.getState().login(owner, tokens(1));
    expect(useSession.getState().user).toBeNull();
    done();
    await p;
    expect(useSession.getState().user).not.toBeNull();
  });

  it("update menggabungkan patch ke user", async () => {
    await useSession.getState().login(owner, tokens(1));
    useSession.getState().update({ fullName: "Budi S." });
    expect(useSession.getState().user).toMatchObject({ fullName: "Budi S.", email: "b@x.id" });
  });

  it("update tanpa user tidak melakukan apa-apa", () => {
    useSession.getState().update({ fullName: "X" });
    expect(useSession.getState().user).toBeNull();
  });

  it("logout membersihkan status merchant, outlet, keranjang, cache, dan token", async () => {
    await useSession.getState().login(owner, tokens(1));
    useMerchantStatus.setState({ status: "ACTIVE", businessName: "Toko" });
    useOutletStore.getState().select("o1");
    useCart.getState().add({ productId: "p", name: "n", price: 1 });
    queryClient.setQueryData(queryKeys.home(null), { x: 1 });

    await useSession.getState().logout();

    expect(useMerchantStatus.getState()).toEqual({ status: undefined, businessName: undefined });
    expect(useOutletStore.getState().selectedOutletId).toBeNull();
    expect(useCart.getState().items).toEqual([]);
    expect(queryClient.getQueryData(queryKeys.home(null))).toBeUndefined();
    expect(write).toHaveBeenLastCalledWith(null);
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
    await useSession.getState().login(owner, tokens(1));
    jest.clearAllMocks();
    await restoreSession();
    expect(read).not.toHaveBeenCalled();
  });

  it("berhenti diam-diam bila tidak ada refresh token", async () => {
    await restoreSession();
    expect(refresh).not.toHaveBeenCalled();
    expect(useSession.getState().user).toBeNull();
  });

  it("memulihkan owner: menyimpan token baru, mengisi onboarding, dan user", async () => {
    read.mockResolvedValue("r0");
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue(profile);
    await restoreSession();
    expect(refresh).toHaveBeenCalledWith("r0", expect.any(AbortSignal));
    expect(write).toHaveBeenCalledWith("r2");
    expect(useOnboarding.getState().email).toBe("b@x.id");
    expect(useOnboarding.getState().phone).toBe("81234");
    expect(useSession.getState().tokens).toEqual(tokens(2));
    expect(useSession.getState().user).toMatchObject({ id: "u1", role: "OWNER", fullName: "Budi", merchantAccess: true });
  });

  it("owner tanpa merchantId mendapat merchantAccess false", async () => {
    read.mockResolvedValue("r0");
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue({ ...profile, merchantId: null });
    await restoreSession();
    expect(useSession.getState().user?.merchantAccess).toBe(false);
  });

  it("memulihkan kasir tanpa menyentuh onboarding dan tanpa merchantAccess", async () => {
    read.mockResolvedValue("r0");
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue({ id: "c1", role: "CASHIER", name: "Sari", username: "sari", outlet: { id: "o1", name: "Cabang" }, mustChangePassword: true });
    await restoreSession();
    expect(useOnboarding.getState().email).toBe("");
    expect(useSession.getState().user).toMatchObject({ role: "CASHIER", email: "", username: "sari", merchantAccess: undefined, mustChangePassword: true });
  });

  it("menghapus token bila akun nonaktif atau peran tidak didukung", async () => {
    read.mockResolvedValue("r0");
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue({ ...profile, isActive: false });
    await restoreSession();
    expect(write).toHaveBeenLastCalledWith(null);
    expect(useSession.getState().user).toBeNull();

    me.mockResolvedValue({ ...profile, role: "SUPER_ADMIN" });
    await restoreSession();
    expect(useSession.getState().user).toBeNull();
  });

  it("menghapus token bila server menolak sesi", async () => {
    read.mockResolvedValue("r0");
    for (const err of [new ApiError(401, "x"), new ApiError(400, "x", "REFRESH_TOKEN_INVALID"),
      new ApiError(403, "x", "ACCOUNT_INACTIVE"), new ApiError(403, "x", "OUTLET_INACTIVE")]) {
      write.mockClear();
      refresh.mockRejectedValueOnce(err);
      await expect(restoreSession()).resolves.toBeUndefined();
      expect(write).toHaveBeenCalledWith(null);
    }
  });

  it("melempar ulang error jaringan dan tidak menghapus token", async () => {
    read.mockResolvedValue("r0");
    refresh.mockRejectedValue(new Error("offline"));
    await expect(restoreSession()).rejects.toThrow("offline");
    expect(write).not.toHaveBeenCalled();
  });

  it("panggilan bersamaan berbagi satu proses pemulihan", async () => {
    read.mockResolvedValue("r0");
    refresh.mockResolvedValue(tokens(2));
    me.mockResolvedValue(profile);
    await Promise.all([restoreSession(), restoreSession()]);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("membatalkan permintaan setelah 12 detik", async () => {
    jest.useFakeTimers();
    read.mockResolvedValue("r0");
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
    await useSession.getState().login(owner, tokens(1));
    const req = jest.fn(async (t: string) => t);
    await expect(withSession(req)).resolves.toBe("a1");
  });

  it("error non-401 dilempar tanpa refresh", async () => {
    await useSession.getState().login(owner, tokens(1));
    await expect(withSession(async () => { throw new ApiError(500, "boom"); })).rejects.toThrow("boom");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("401 memicu refresh, menyimpan token baru, lalu mengulang request", async () => {
    await useSession.getState().login(owner, tokens(1));
    refresh.mockResolvedValue(tokens(2));
    const req = jest.fn(async (t: string) => { if (t === "a1") throw new ApiError(401, "exp"); return t; });
    await expect(withSession(req)).resolves.toBe("a2");
    expect(write).toHaveBeenCalledWith("r2");
    expect(useSession.getState().tokens).toEqual(tokens(2));
  });

  it("beberapa request 401 bersamaan hanya melakukan satu refresh", async () => {
    await useSession.getState().login(owner, tokens(1));
    refresh.mockResolvedValue(tokens(2));
    const req = async (t: string) => { if (t === "a1") throw new ApiError(401, "exp"); return t; };
    const results = await Promise.all([withSession(req), withSession(req), withSession(req)]);
    expect(results).toEqual(["a2", "a2", "a2"]);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("refresh ditolak: logout dan pesan sesuai peran owner", async () => {
    await useSession.getState().login(owner, tokens(1));
    refresh.mockRejectedValue(new ApiError(401, "x"));
    await expect(withSession(async () => { throw new ApiError(401, "exp"); })).rejects.toThrow("Sesi berakhir. Silakan masuk kembali.");
    expect(useSession.getState().user).toBeNull();
  });

  it("refresh ditolak: pesan kasir menyebut perangkat lain", async () => {
    await useSession.getState().login(cashier, tokens(1));
    refresh.mockRejectedValue(new ApiError(401, "x"));
    await expect(withSession(async () => { throw new ApiError(401, "exp"); })).rejects.toThrow(/perangkat lain/);
  });

  it("refresh gagal karena jaringan: error dilempar dan sesi tetap", async () => {
    await useSession.getState().login(owner, tokens(1));
    refresh.mockRejectedValue(new Error("offline"));
    await expect(withSession(async () => { throw new ApiError(401, "exp"); })).rejects.toThrow("offline");
    expect(useSession.getState().user).not.toBeNull();
  });

  it("gagal menyimpan token baru menampilkan banner tetapi request tetap lanjut", async () => {
    await useSession.getState().login(owner, tokens(1));
    refresh.mockResolvedValue(tokens(2));
    write.mockRejectedValueOnce(new Error("disk"));
    const req = async (t: string) => { if (t === "a1") throw new ApiError(401, "exp"); return t; };
    await expect(withSession(req)).resolves.toBe("a2");
    expect(useInAppBanner.getState().current?.title).toBe("Sesi tidak tersimpan");
  });

  it("memakai token terbaru bila sudah diganti saat request berjalan", async () => {
    await useSession.getState().login(owner, tokens(1));
    const req = jest.fn(async (t: string) => {
      if (t === "a1") { useSession.setState({ tokens: tokens(5) }); throw new ApiError(401, "exp"); }
      return t;
    });
    await expect(withSession(req)).resolves.toBe("a5");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("sesi berubah (logout) saat request 401: error sesi berakhir", async () => {
    await useSession.getState().login(owner, tokens(1));
    const req = async () => { await useSession.getState().logout(); throw new ApiError(401, "exp"); };
    await expect(withSession(req)).rejects.toThrow("Sesi telah berakhir.");
  });

  it("MERCHANT_SUSPENDED pada owner menandai merchant ditangguhkan", async () => {
    await useSession.getState().login(owner, tokens(1));
    await expect(withSession(async () => { throw new ApiError(403, "x", "MERCHANT_SUSPENDED"); })).rejects.toBeInstanceOf(ApiError);
    expect(useMerchantStatus.getState().status).toBe("SUSPENDED");
  });

  it("MERCHANT_SUSPENDED pada kasir tidak mengubah status merchant", async () => {
    await useSession.getState().login(cashier, tokens(1));
    await expect(withSession(async () => { throw new ApiError(403, "x", "MERCHANT_SUSPENDED"); })).rejects.toBeDefined();
    expect(useMerchantStatus.getState().status).toBeUndefined();
  });

  it("OUTLET_INACTIVE (403) pada kasir: logout dan banner peringatan", async () => {
    await useSession.getState().login(cashier, tokens(1));
    await expect(withSession(async () => { throw new ApiError(403, "x", "OUTLET_INACTIVE"); })).rejects.toBeInstanceOf(ApiError);
    expect(useSession.getState().user).toBeNull();
    expect(useInAppBanner.getState().current).toMatchObject({ title: "Outlet tidak aktif", tone: "warning" });
  });
});

describe("session-store: withMerchantWrite", () => {
  it("menolak tulis untuk owner yang ditangguhkan", async () => {
    await useSession.getState().login(owner, tokens(1));
    useMerchantStatus.setState({ status: "SUSPENDED" });
    const req = jest.fn();
    await expect(withMerchantWrite(req)).rejects.toMatchObject({ status: 403, code: "MERCHANT_SUSPENDED" });
    expect(req).not.toHaveBeenCalled();
  });

  it("meneruskan ke withSession bila merchant aktif", async () => {
    await useSession.getState().login(owner, tokens(1));
    useMerchantStatus.setState({ status: "ACTIVE" });
    await expect(withMerchantWrite(async (t) => t)).resolves.toBe("a1");
  });

  it("kasir tidak terkena blokir status merchant", async () => {
    await useSession.getState().login(cashier, tokens(1));
    useMerchantStatus.setState({ status: "SUSPENDED" });
    await expect(withMerchantWrite(async (t) => t)).resolves.toBe("a1");
  });
});
