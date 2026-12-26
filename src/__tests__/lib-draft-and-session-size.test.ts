import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

import { expoSecureAdapter } from "@/lib/session-storage";
import { useFormDraft } from "@/store/form-draft-store";

jest.mock("@/services/http", () => ({ useMock: false, apiBaseUrl: "https://api.test" }));

const KEY = "wondr-auth-secure";
const write = SecureStore.setItemAsync as jest.Mock;
const session = (accessToken: string, fullName = "Budi") => JSON.stringify({
  state: { token: { accessToken, refreshToken: "rt", tokenType: "Bearer", expiresIn: 900 }, user: { fullName } },
  version: 0,
});
const saved = () => write.mock.calls.at(-1)![1] as string;

describe("draf outlet di AsyncStorage", () => {
  const outlet = { name: "Kemang", qrisName: "KEMANG", address: "Jl. Kemang Raya 1", city: "3171", coordinates: "-6.2, 106.8", accountId: "acc-1" };

  it("tidak memuat alamat, koordinat, atau rekening, tetapi tetap ada di memori", async () => {
    useFormDraft.getState().setOutlet(outlet);
    await new Promise((resolve) => setImmediate(resolve));
    const stored = await AsyncStorage.getItem("form-drafts");
    expect(JSON.parse(stored!).state.outlet).toEqual({ ...outlet, address: "", coordinates: "", accountId: "" });
    expect(useFormDraft.getState().outlet).toEqual(outlet);
  });

  it("membersihkan draf versi lama saat dibaca", async () => {
    await AsyncStorage.setItem("form-drafts", JSON.stringify({ state: { product: null, outlet }, version: 1 }));
    await useFormDraft.persist.rehydrate();
    expect(useFormDraft.getState().outlet).toEqual({ ...outlet, address: "", coordinates: "", accountId: "" });
    expect(await AsyncStorage.getItem("form-drafts")).not.toContain("Jl. Kemang");
  });
});

describe("ukuran sesi di SecureStore", () => {
  beforeEach(() => write.mockClear());

  it("sesi kecil disimpan utuh", async () => {
    await expoSecureAdapter.setItem(KEY, session("a".repeat(200)));
    expect(JSON.parse(saved()).state.user).toEqual({ fullName: "Budi" });
  });

  it.each([
    ["access token panjang", session("a".repeat(2100))],
    ["karakter multi-byte", session("a", "é".repeat(1100))],
  ])("di atas 2 KB (%s) hanya refresh token yang disimpan", async (_name, value) => {
    await expoSecureAdapter.setItem(KEY, value);
    const stored = JSON.parse(saved());
    expect(stored.state).toEqual({ token: { accessToken: "", refreshToken: "rt", tokenType: "Bearer", expiresIn: 900 }, user: null });
    expect(stored.apiBaseUrl).toBe("https://api.test");
    expect(saved().length).toBeLessThan(2048);
  });
});
