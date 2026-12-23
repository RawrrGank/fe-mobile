import { queryClient } from "@/lib/query-client";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { pos } from "@/services/pos";
import { useOutletStore } from "@/store/outlet-store";
import { refreshPosStatus, setPosActive, usePos } from "@/store/pos-store";
import { useAuthStore } from "@/store/session-store";

jest.mock("@/services/pos", () => ({ pos: { status: jest.fn() } }));
jest.mock("@/lib/session-storage", () => ({ expoSecureAdapter: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() } }));

const status = pos.status as jest.Mock;
const owner = { fullName: "Budi", email: "b@x.id" };

beforeEach(async () => {
  await useAuthStore.getState().logout();
  usePos.getState().reset();
  useOutletStore.setState({ selectedOutletId: null, checkoutOutletId: null });
  status.mockReset();
});

describe("pos-store", () => {
  it("awalnya active undefined (belum dimuat)", () => {
    expect(usePos.getState().active).toBeUndefined();
  });

  it("setPosActive dan reset", () => {
    setPosActive(true);
    expect(usePos.getState().active).toBe(true);
    usePos.getState().reset();
    expect(usePos.getState().active).toBeUndefined();
  });

  it("refreshPosStatus menyimpan status dari server dan mengembalikannya", async () => {
    await useAuthStore.getState().login(owner);
    status.mockResolvedValue({ posActive: true });
    await expect(refreshPosStatus()).resolves.toBe(true);
    expect(usePos.getState().active).toBe(true);
    status.mockResolvedValue({ posActive: false });
    await expect(refreshPosStatus()).resolves.toBe(false);
    expect(usePos.getState().active).toBe(false);
  });

  it("posActive tidak ada dianggap false", async () => {
    status.mockResolvedValue({});
    await expect(refreshPosStatus()).resolves.toBe(false);
    expect(usePos.getState().active).toBe(false);
  });

  it("tidak menimpa state bila pengguna berganti saat permintaan berjalan", async () => {
    await useAuthStore.getState().login(owner);
    status.mockImplementation(async () => {
      await useAuthStore.getState().logout();
      return { posActive: true };
    });
    await expect(refreshPosStatus()).resolves.toBe(true);
    expect(usePos.getState().active).toBeUndefined();
  });

  it("logout mereset status POS", async () => {
    await useAuthStore.getState().login(owner);
    setPosActive(true);
    await useAuthStore.getState().logout();
    expect(usePos.getState().active).toBeUndefined();
  });

  it("error dari service diteruskan", async () => {
    status.mockRejectedValue(new Error("gagal"));
    await expect(refreshPosStatus()).rejects.toThrow("gagal");
  });
});

describe("outlet-store", () => {
  it("select dan selectCheckout menyimpan id masing-masing", () => {
    useOutletStore.getState().select("o1");
    useOutletStore.getState().selectCheckout("o2");
    expect(useOutletStore.getState()).toMatchObject({ selectedOutletId: "o1", checkoutOutletId: "o2" });
  });

  it("invalidate membatalkan query outlet di cache TanStack", () => {
    const spy = jest.spyOn(queryClient, "invalidateQueries");
    useOutletStore.getState().invalidate();
    expect(spy).toHaveBeenCalledWith({ queryKey: ["outlets"] });
    spy.mockRestore();
  });

  it("reset mengosongkan pilihan outlet", () => {
    useOutletStore.getState().select("o1");
    useOutletStore.getState().reset();
    expect(useOutletStore.getState()).toMatchObject({ selectedOutletId: null, checkoutOutletId: null });
  });

  it("persist hanya menyimpan pilihan outlet", async () => {
    useOutletStore.getState().select("o9");
    useOutletStore.getState().invalidate();
    await new Promise((r) => setImmediate(r));
    const raw = await AsyncStorage.getItem("outlet-selection");
    const saved = JSON.parse(raw as string);
    expect(saved.version).toBe(1);
    expect(saved.state).toEqual({ selectedOutletId: "o9", checkoutOutletId: null });
  });

  it("rehydrate memulihkan pilihan dari storage", async () => {
    await AsyncStorage.setItem("outlet-selection", JSON.stringify({ state: { selectedOutletId: "o7", checkoutOutletId: "o8" }, version: 1 }));
    await useOutletStore.persist.rehydrate();
    expect(useOutletStore.getState()).toMatchObject({ selectedOutletId: "o7", checkoutOutletId: "o8" });
  });
});
