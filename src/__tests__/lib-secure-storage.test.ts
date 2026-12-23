import * as SecureStore from "expo-secure-store";

import { clearSecureData, createSecureStorage, registerSecureKey } from "@/lib/secure-storage";
import { useOnboarding } from "@/store/onboarding-store";
import { useAuthStore } from "@/store/session-store";

const store = SecureStore as unknown as Record<"getItemAsync" | "setItemAsync" | "deleteItemAsync", jest.Mock>;

beforeEach(() => jest.clearAllMocks());

describe("secure-storage", () => {
  it("clearSecureData menghapus semua key terdaftar", async () => {
    registerSecureKey("kunci-lain");
    await clearSecureData();
    const deleted = store.deleteItemAsync.mock.calls.map(([key]) => key);
    expect(deleted).toEqual(expect.arrayContaining(["wondr-refresh-token", "onboarding-draft", "kunci-lain"]));
  });

  it("tetap menghapus key lain bila satu key gagal, lalu melaporkan galatnya", async () => {
    registerSecureKey("kunci-gagal");
    store.deleteItemAsync.mockImplementation(async (key: string) => { if (key === "kunci-gagal") throw new Error("keychain"); });
    await expect(clearSecureData()).rejects.toThrow("keychain");
    expect(store.deleteItemAsync.mock.calls.map(([key]) => key)).toEqual(expect.arrayContaining(["wondr-refresh-token", "onboarding-draft"]));
    store.deleteItemAsync.mockImplementation(async () => undefined);
  });

  it("tulisan draf yang gagal tidak melempar (best-effort)", async () => {
    store.setItemAsync.mockRejectedValueOnce(new Error("terlalu besar"));
    const storage = createSecureStorage("draf-uji")!;
    await expect(storage.setItem("draf-uji", { state: {}, version: 1 })).resolves.toBeUndefined();
  });
});

describe("logout dan SecureStore", () => {
  it("menyimpan draf identitas di SecureStore tanpa foto, lalu menghapusnya saat logout", async () => {
    await useAuthStore.getState().login({ fullName: "Budi", email: "b@x.id" });
    useOnboarding.getState().set({ ktp: { nik: "3171000000000001", name: "Budi" }, ktpPhoto: { uri: "file:///ktp.jpg" } as never });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const written = store.setItemAsync.mock.calls.find(([key]) => key === "onboarding-draft");
    expect(written).toBeDefined();
    expect(JSON.parse(written![1]).state).toMatchObject({ ktp: { nik: "3171000000000001" } });
    expect(JSON.parse(written![1]).state).not.toHaveProperty("ktpPhoto");

    await useAuthStore.getState().logout();
    expect(useOnboarding.getState().ktp).toBeNull();
    const deleted = store.deleteItemAsync.mock.calls.map(([key]) => key);
    expect(deleted).toEqual(expect.arrayContaining(["wondr-refresh-token", "onboarding-draft"]));
  });

  it("logout menolak bila SecureStore gagal menghapus, tapi sesi di memori tetap bersih", async () => {
    await useAuthStore.getState().login({ fullName: "Budi", email: "b@x.id" });
    store.deleteItemAsync.mockRejectedValueOnce(new Error("gagal"));
    await expect(useAuthStore.getState().logout()).rejects.toThrow();
    expect(useAuthStore.getState().user).toBeNull();
  });
});
