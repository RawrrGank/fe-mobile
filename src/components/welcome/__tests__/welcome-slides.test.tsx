import { AccessibilityInfo } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { WelcomeSlides } from "../welcome-slides";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const wrap = (ui: React.ReactElement) => <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>;

describe("WelcomeSlides", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: jest.fn() } as never);
  });
  afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

  it("menampilkan keempat judul slide dan tombol aksi", async () => {
    await render(wrap(<WelcomeSlides onRegister={jest.fn()} onLogin={jest.fn()} />));
    expect(screen.getByText("Terima pembayaran QRIS dengan mudah")).toBeTruthy();
    expect(screen.getByText("Pantau performa bisnismu", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("Slide 1 dari 4: Terima pembayaran QRIS dengan mudah")).toBeTruthy();
    expect(screen.getByText("Daftar Jadi Merchant")).toBeTruthy();
  });

  it("tombol Daftar dan Masuk memanggil callback masing-masing", async () => {
    const onRegister = jest.fn();
    const onLogin = jest.fn();
    await render(wrap(<WelcomeSlides onRegister={onRegister} onLogin={onLogin} />));
    await fireEvent.press(screen.getByTestId("btn-welcome-register"));
    await fireEvent.press(screen.getByTestId("btn-welcome-login"));
    expect(onRegister).toHaveBeenCalledTimes(1);
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it("jeda menampilkan tombol Sebelumnya/Berikutnya dan mengganti slide", async () => {
    await render(wrap(<WelcomeSlides onRegister={jest.fn()} onLogin={jest.fn()} />));
    expect(screen.queryByText("Berikutnya")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Jeda slide otomatis"));
    expect(screen.getByLabelText("Lanjutkan slide otomatis")).toBeTruthy();
    await fireEvent.press(screen.getByText("Berikutnya"));
    expect(screen.getByText("Slide 2 dari 4: Kasir dengan stok otomatis")).toBeTruthy();
    await fireEvent.press(screen.getByText("Sebelumnya"));
    expect(screen.getByText("Slide 1 dari 4: Terima pembayaran QRIS dengan mudah")).toBeTruthy();
  });

  it("Sebelumnya nonaktif di slide pertama dan Berikutnya nonaktif di slide terakhir", async () => {
    await render(wrap(<WelcomeSlides onRegister={jest.fn()} onLogin={jest.fn()} />));
    await fireEvent.press(screen.getByLabelText("Jeda slide otomatis"));
    expect(screen.getByRole("button", { name: "Sebelumnya" })).toBeDisabled();
    for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByText("Berikutnya"));
    expect(screen.getByText("Slide 4 dari 4: Pantau performa bisnismu")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Berikutnya" })).toBeDisabled();
  });

  it("slide maju otomatis setelah 5 detik", async () => {
    jest.useFakeTimers();
    await render(wrap(<WelcomeSlides onRegister={jest.fn()} onLogin={jest.fn()} />));
    for (let i = 0; i < 55; i++) await act(async () => { await jest.advanceTimersByTimeAsync(100); });
    expect(screen.getByText(/^Slide 2 dari 4/)).toBeTruthy();
  });

  it("reduce motion: tanpa tombol jeda, kontrol manual langsung tampil", async () => {
    (AccessibilityInfo.isReduceMotionEnabled as jest.Mock).mockResolvedValue(true);
    await render(wrap(<WelcomeSlides onRegister={jest.fn()} onLogin={jest.fn()} />));
    await act(async () => {});
    expect(screen.queryByLabelText("Jeda slide otomatis")).toBeNull();
    expect(screen.getByText("Berikutnya")).toBeTruthy();
  });
});
