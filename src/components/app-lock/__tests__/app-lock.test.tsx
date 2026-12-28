import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { AppState } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppLock } from "@/components/app-lock";
import { LOCK_AFTER_MS, useAppLock, verifyOwner } from "@/store/app-lock-store";
import { useCart } from "@/store/cart-store";
import { useAuthStore, type User } from "@/store/session-store";

jest.mock("react-native-screens", () => ({ FullWindowOverlay: ({ children }: { children: React.ReactNode }) => children }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const owner: User = { id: "u1", fullName: "Rina", email: "rina@x.id", role: "OWNER", merchantAccess: true };
const PIN = "258046";
const local = LocalAuthentication as unknown as Record<"getEnrolledLevelAsync" | "supportedAuthenticationTypesAsync" | "authenticateAsync", jest.Mock>;
let changeState: (state: string) => void = () => undefined;

const open = () => render(<SafeAreaProvider initialMetrics={metrics}><AppLock /></SafeAreaProvider>);
const type = async (pin: string) => {
  for (const digit of pin) await fireEvent.press(screen.getByTestId(`key-${digit}`));
};
const withPin = async (biometric = false) => {
  await useAuthStore.getState().login(owner);
  await useAppLock.getState().setPin("u1", PIN, biometric);
};
const enrolled = () => {
  local.getEnrolledLevelAsync.mockResolvedValue(3);
  local.supportedAuthenticationTypesAsync.mockResolvedValue([2]);
};

beforeEach(async () => {
  jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
    changeState = listener as never;
    return { remove: jest.fn() } as never;
  });
  local.getEnrolledLevelAsync.mockResolvedValue(0);
  local.supportedAuthenticationTypesAsync.mockResolvedValue([]);
  local.authenticateAsync.mockReset().mockResolvedValue({ success: false, error: "user_cancel" });
  await useAuthStore.getState().logout();
  useAppLock.getState().forget();
});
afterEach(() => jest.restoreAllMocks());

describe("membuat PIN", () => {
  it("wajib setelah masuk; PIN mudah dan ulangan yang beda ditolak", async () => {
    await useAuthStore.getState().login(owner);
    await open();
    await type("123456");
    expect(screen.getByText(/terlalu mudah ditebak/)).toBeTruthy();
    await type(PIN);
    expect(screen.getByText("Ulangi PIN")).toBeTruthy();
    await type("258047");
    expect(await screen.findByText(/PIN tidak sama/)).toBeTruthy();
    await type(PIN);
    await type(PIN);
    await waitFor(() => expect(screen.queryByTestId("app-lock-setup")).toBeNull());
    expect(useAppLock.getState().record).toMatchObject({ owner: "u1", biometric: false });
    expect(JSON.stringify(useAppLock.getState().record)).not.toContain(PIN);
  });

  it("menawarkan biometrik bila tersedia", async () => {
    enrolled();
    local.authenticateAsync.mockResolvedValue({ success: true });
    await useAuthStore.getState().login(owner);
    await open();
    await type(PIN);
    await type(PIN);
    await fireEvent.press(await screen.findByTestId("btn-biometric-enable"));
    await waitFor(() => expect(useAppLock.getState().record?.biometric).toBe(true));
  });

  it("akun lain di HP yang sama membuat PIN sendiri", async () => {
    await withPin();
    await useAuthStore.getState().login({ ...owner, id: "u2" });
    await open();
    expect(screen.getByTestId("app-lock-setup")).toBeTruthy();
  });

  it.each<[string, User]>([
    ["kasir", { ...owner, role: "CASHIER" }],
    ["pemilik yang masih mendaftar", { ...owner, merchantAccess: false }],
  ])("tidak berlaku untuk %s", async (_name, user) => {
    await useAuthStore.getState().login(user);
    await open();
    expect(screen.queryByTestId(/app-lock/)).toBeNull();
  });
});

describe("membuka kunci", () => {
  it("PIN salah ditolak, PIN benar membuka dan mengembalikan hitungan", async () => {
    await withPin();
    useAppLock.getState().lock();
    await open();
    await type("999111");
    expect(await screen.findByText(/Sisa 4 percobaan/)).toBeTruthy();
    expect(screen.getByTestId("app-lock-unlock")).toBeTruthy();
    await type(PIN);
    await waitFor(() => expect(screen.queryByTestId("app-lock-unlock")).toBeNull());
    expect(useAppLock.getState().record?.failed).toBe(0);
  });

  it("5 kali salah mengeluarkan akun, walau keranjang masih berisi", async () => {
    await withPin();
    useCart.getState().add({ productId: "p1", name: "Kopi", price: 1000 });
    useAppLock.getState().lock();
    await open();
    for (let attempt = 1; attempt < 5; attempt += 1) {
      await type("999111");
      await screen.findByText(new RegExp(`Sisa ${5 - attempt} percobaan`));
    }
    await type("999111");
    await waitFor(() => expect(useAppLock.getState().record).toBeNull());
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("hitungan yang sudah habis tidak bisa dipakai lagi setelah aplikasi ditutup paksa", async () => {
    await withPin();
    const record = useAppLock.getState().record!;
    useAppLock.setState({ record: { ...record, failed: 5 }, locked: true });
    expect(await useAppLock.getState().checkPin(PIN)).toBe("blocked");
  });

  it("biometrik langsung diminta dan membuka kunci", async () => {
    enrolled();
    await withPin(true);
    useAppLock.getState().lock();
    local.authenticateAsync.mockResolvedValue({ success: true });
    await open();
    await waitFor(() => expect(useAppLock.getState().locked).toBe(false));
    expect(local.authenticateAsync).toHaveBeenCalledWith(expect.objectContaining({ disableDeviceFallback: true, biometricsSecurityLevel: "strong" }));
  });

  it("biometrik gagal tetap terkunci", async () => {
    enrolled();
    await withPin(true);
    useAppLock.getState().lock();
    await open();
    await waitFor(() => expect(local.authenticateAsync).toHaveBeenCalled());
    expect(screen.getByTestId("app-lock-unlock")).toBeTruthy();
  });

  it("lupa PIN: keluar dari akun", async () => {
    await withPin();
    useAppLock.getState().lock();
    await open();
    await fireEvent.press(screen.getByTestId("btn-pin-forgot"));
    await fireEvent.press(screen.getByTestId("btn-pin-forgot-logout"));
    await waitFor(() => expect(useAppLock.getState().record).toBeNull());
    expect(useAuthStore.getState().user).toBeNull();
  });
});

describe("logout biasa", () => {
  it("PIN dan biometrik tetap dipakai saat akun yang sama masuk lagi", async () => {
    await withPin(true);
    await useAppLock.getState().checkPin("999111");
    const remove = jest.mocked(SecureStore.deleteItemAsync);
    remove.mockClear();
    await useAuthStore.getState().logout();
    expect(remove).toHaveBeenCalledWith("onboarding-draft");
    expect(remove).not.toHaveBeenCalledWith("wondr-app-lock");
    expect(useAppLock.getState().locked).toBe(true);

    await useAuthStore.getState().login(owner);
    await open();
    expect(screen.queryByTestId(/app-lock/)).toBeNull();
    expect(useAppLock.getState().record).toMatchObject({ owner: "u1", biometric: true, failed: 0 });
    expect(await useAppLock.getState().checkPin(PIN)).toBe("ok");
  });
});

it("mengunci setelah lebih dari 30 detik di latar belakang, bukan setelah jeda singkat atau inactive", async () => {
  await withPin();
  await open();
  const now = jest.spyOn(Date, "now");
  const leave = async (state: string, ms: number) => {
    now.mockReturnValue(1_000_000);
    await act(async () => changeState(state));
    now.mockReturnValue(1_000_000 + ms);
    await act(async () => changeState("active"));
  };
  await leave("background", LOCK_AFTER_MS - 1);
  await leave("inactive", LOCK_AFTER_MS * 2);
  expect(useAppLock.getState().locked).toBe(false);
  await leave("background", LOCK_AFTER_MS + 1);
  expect(useAppLock.getState().locked).toBe(true);
});

describe("verifikasi ulang", () => {
  it("lolos hanya dengan PIN benar", async () => {
    await withPin();
    await open();
    let result: boolean | undefined;
    await act(async () => { void verifyOwner("Refund Rp1.000.").then((ok) => { result = ok; }); });
    expect(screen.getByText("Refund Rp1.000.")).toBeTruthy();
    await type("999111");
    await screen.findByText(/Sisa 4/);
    expect(result).toBeUndefined();
    await type(PIN);
    await waitFor(() => expect(result).toBe(true));
  });

  it("batal, terkunci, dan tanpa PIN tidak lolos", async () => {
    expect(await verifyOwner("x")).toBe(false);
    await withPin();
    await open();
    let result: boolean | undefined;
    const ask = () => act(async () => { result = undefined; void verifyOwner("x").then((ok) => { result = ok; }); });
    await ask();
    await fireEvent.press(screen.getByTestId("btn-pin-cancel"));
    await waitFor(() => expect(result).toBe(false));
    await ask();
    await act(async () => useAppLock.getState().lock());
    expect(result).toBe(false);
  });
});
