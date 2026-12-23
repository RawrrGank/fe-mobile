import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InAppBannerHost } from "@/components/ui";
import { hideBanner, showBanner } from "@/store/in-app-banner-store";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 0 } };
const setup = () => render(<GestureHandlerRootView><SafeAreaProvider initialMetrics={metrics}><InAppBannerHost /></SafeAreaProvider></GestureHandlerRootView>);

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

  it("geser ke atas cukup jauh menutup banner", async () => {
    await setup();
    await act(async () => { showBanner({ title: "Geser saya", duration: 60_000 }); });
    await act(async () => {
      fireGestureHandler(getByGestureTestId("banner-swipe"), [{ translationY: 0 }, { translationY: -60 }, { translationY: -60 }]);
    });
    await act(async () => { jest.advanceTimersByTime(500); });
    expect(screen.queryByText("Geser saya")).toBeNull();
  });

  it("geser pendek mengembalikan banner dan tidak menutupnya", async () => {
    await setup();
    await act(async () => { showBanner({ title: "Geser pendek", duration: 60_000 }); });
    await act(async () => {
      fireGestureHandler(getByGestureTestId("banner-swipe"), [{ translationY: 0 }, { translationY: -10 }, { translationY: -10 }]);
    });
    await act(async () => { jest.advanceTimersByTime(500); });
    expect(screen.getByText("Geser pendek")).toBeTruthy();
  });
});
