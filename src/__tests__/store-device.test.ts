import AsyncStorage from "@react-native-async-storage/async-storage";

import { outletCodePattern } from "@/lib/validation";

type Device = typeof import("@/store/device-store").useDevice;

async function load(os: string, files: Record<string, string> = {}, saved?: string) {
  jest.resetModules();
  jest.doMock("react-native", () => ({ Platform: { OS: os } }));
  jest.doMock("expo-file-system", () => ({
    Paths: { document: "/doc" },
    File: jest.fn((_: string, name: string) => ({ exists: name in files, textSync: () => files[name] })),
  }));
  const storage = require("@react-native-async-storage/async-storage").default ?? require("@react-native-async-storage/async-storage");
  await storage.clear();
  if (saved !== undefined) await storage.setItem("device-flags", saved);
  const useDevice: Device = require("@/store/device-store").useDevice;
  await useDevice.persist.rehydrate();
  return { useDevice, storage: storage as typeof AsyncStorage };
}

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

it("outletCodePattern menerima format abcd-12 saja", () => {
  expect(outletCodePattern.test("ab12-34")).toBe(true);
  for (const v of ["AB12-34", "ab12-3", "ab1-34", "ab12_34", "ab12-345", ""]) expect(outletCodePattern.test(v)).toBe(false);
});

it("menyimpan penanda lewat persist", async () => {
  const { useDevice, storage } = await load("ios");
  expect(useDevice.getState()).toMatchObject({ welcomeSeen: false, outletCode: "" });
  useDevice.getState().markWelcomeSeen();
  useDevice.getState().rememberOutletCode("ab12-34");
  expect(JSON.parse((await storage.getItem("device-flags"))!).state).toEqual({ welcomeSeen: true, outletCode: "ab12-34" });
});

it("membaca file lama sekali saat pindah (native)", async () => {
  const { useDevice } = await load("android", { "wondr-welcome-seen": "1", "wondr-cashier-outlet-code": "ab12-34" });
  expect(useDevice.getState()).toMatchObject({ welcomeSeen: true, outletCode: "ab12-34" });
});

it("membaca localStorage lama (web)", async () => {
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (key: string) => (key === "wondr-welcome-seen" ? "1" : null) };
  const { useDevice } = await load("web");
  expect(useDevice.getState().welcomeSeen).toBe(true);
});

it("simpanan rusak dihapus dan hidrasi tetap selesai", async () => {
  const { useDevice, storage } = await load("ios", {}, "{rusak");
  expect(useDevice.persist.hasHydrated()).toBe(true);
  expect(await storage.getItem("device-flags")).toBeNull();
});
