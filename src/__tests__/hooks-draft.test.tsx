import { act, renderHook } from "@testing-library/react-native";

import { useApplicationDraft } from "@/hooks/use-application-draft";
import { ApiError } from "@/services/http";
import { onboarding } from "@/services/onboarding";
import { useOnboarding } from "@/store/onboarding-store";
import { useAuthStore } from "@/store/session-store";

const flags = { mock: true };
jest.mock("@/services/http", () => {
  const actual = jest.requireActual("@/services/http");
  const mocked = { ...actual };
  Object.defineProperty(mocked, "useMock", { get: () => flags.mock, enumerable: true });
  return mocked;
});
jest.mock("@/services/onboarding", () => {
  const actual = jest.requireActual("@/services/onboarding");
  return { ...actual, onboarding: { save: jest.fn() } };
});

const save = onboarding.save as jest.Mock;
const app = (id: string) => ({ id, status: "DRAFT" }) as never;

beforeEach(() => {
  jest.clearAllMocks();
  flags.mock = true;
  useOnboarding.setState({ application: null });
});

describe("useApplicationDraft", () => {
  it("menyimpan draft (mock) dan mengisi store", async () => {
    save.mockResolvedValue(app("1"));
    const { result } = await renderHook(() => useApplicationDraft());
    let ok = false;
    await act(async () => { ok = await result.current.save({ owner: { name: "Budi" } }); });
    expect(ok).toBe(true);
    expect(save).toHaveBeenCalledWith("", { owner: { name: "Budi" } });
    expect(useOnboarding.getState().application).toEqual(app("1"));
    expect(result.current.busy).toBe(false);
    expect(result.current.error).toBe("");
  });

  it("draft kosong dengan application ada tidak memanggil service, tapi menjalankan update", async () => {
    useOnboarding.setState({ application: app("1") });
    const update = jest.fn(async () => app("2"));
    const { result } = await renderHook(() => useApplicationDraft());
    await act(async () => { await result.current.save({}, update); });
    expect(save).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(app("1"));
    expect(useOnboarding.getState().application).toEqual(app("2"));
  });

  it("mode nyata memakai token sesi", async () => {
    flags.mock = false;
    await useAuthStore.getState().login({ fullName: "B", email: "b@x.id" }, { accessToken: "tok", refreshToken: "r" } as never);
    save.mockResolvedValue(app("1"));
    const { result } = await renderHook(() => useApplicationDraft());
    await act(async () => { await result.current.save({ owner: { name: "B" } }); });
    expect(save).toHaveBeenCalledWith("tok", { owner: { name: "B" } });
  });

  it("gagal: error pesan bank dan field error, clearField membersihkan", async () => {
    save.mockRejectedValue(new ApiError(422, "x", "BANK_ACCOUNT_HOLDER_MISMATCH"));
    const { result } = await renderHook(() => useApplicationDraft());
    let ok = true;
    await act(async () => { ok = await result.current.save({ owner: { name: "B" } }); });
    expect(ok).toBe(false);
    expect(result.current.error).toContain("Nama pemilik rekening");
    expect(result.current.fields["bankAccount.accountHolderName"]).toBeTruthy();
    expect(result.current.busy).toBe(false);
    await act(async () => result.current.clearField("bankAccount.accountHolderName"));
    expect(result.current.fields).toEqual({});
    expect(result.current.error).toBe("");
  });

  it("error biasa memakai pesan error", async () => {
    save.mockRejectedValue(new Error("Offline"));
    const { result } = await renderHook(() => useApplicationDraft());
    await act(async () => { await result.current.save({ owner: { name: "B" } }); });
    expect(result.current.error).toBe("Offline");
  });

  it("save kedua saat masih berjalan ditolak", async () => {
    let resolve!: (v: unknown) => void;
    save.mockReturnValue(new Promise((r) => { resolve = r; }));
    const { result } = await renderHook(() => useApplicationDraft());
    let first!: Promise<boolean>;
    let second = true;
    await act(async () => {
      first = result.current.save({ owner: { name: "B" } });
      second = await result.current.save({ owner: { name: "B" } });
    });
    expect(second).toBe(false);
    await act(async () => { resolve(app("1")); await first; });
    expect(save).toHaveBeenCalledTimes(1);
  });
});
