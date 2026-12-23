import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InAppBannerHost } from "@/components/ui";
import { hideBanner, showBanner } from "@/store/in-app-banner-store";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 0 } };
const setup = () => render(<SafeAreaProvider initialMetrics={metrics}><InAppBannerHost /></SafeAreaProvider>);

describe("InAppBannerHost", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(async () => {
    await act(async () => { hideBanner(); });
    jest.useRealTimers();
  });

  it("tanpa banner tidak merender apa pun", async () => {
    await setup();
    expect(screen.queryByTestId("in-app-banner")).toBeNull();
  });

  it("menampilkan judul, pesan, eyebrow, dan extra", async () => {
    await setup();
    await act(async () => { showBanner({ title: "Pembayaran masuk", message: "QRIS", eyebrow: "Baru", extra: "dan 2 lainnya" }); });
    expect(screen.getByText("Pembayaran masuk")).toBeTruthy();
    expect(screen.getByText("QRIS")).toBeTruthy();
    expect(screen.getByText("Baru")).toBeTruthy();
    expect(screen.getByText("dan 2 lainnya")).toBeTruthy();
  });

  it("banner baru menggantikan yang lama", async () => {
    await setup();
    await act(async () => { showBanner({ title: "Pertama" }); });
    await act(async () => { showBanner({ title: "Kedua" }); });
    expect(screen.queryByText("Pertama")).toBeNull();
    expect(screen.getByText("Kedua")).toBeTruthy();
  });

  it("tap banner memanggil onPress", async () => {
    const onPress = jest.fn();
    await setup();
    await act(async () => { showBanner({ title: "Tap saya", onPress }); });
    await fireEvent.press(screen.getByText("Tap saya"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("tombol tutup menyembunyikan banner", async () => {
    await setup();
    await act(async () => { showBanner({ title: "Tutup saya" }); });
    await fireEvent.press(screen.getByTestId("btn-banner-close"));
    await act(async () => { jest.advanceTimersByTime(500); });
    expect(screen.queryByText("Tutup saya")).toBeNull();
  });

  it("hilang otomatis setelah duration", async () => {
    await setup();
    await act(async () => { showBanner({ title: "Sementara", duration: 1000 }); });
    expect(screen.getByText("Sementara")).toBeTruthy();
    await act(async () => { jest.advanceTimersByTime(1000); });
    await act(async () => { jest.advanceTimersByTime(500); });
    expect(screen.queryByText("Sementara")).toBeNull();
  });

  it("varian payment merender judul besar", async () => {
    await setup();
    await act(async () => { showBanner({ title: "Rp 25.000", variant: "payment" }); });
    expect(screen.getByText("Rp 25.000")).toBeTruthy();
  });
});
