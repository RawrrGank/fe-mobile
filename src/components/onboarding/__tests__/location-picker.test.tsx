import { Linking } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { getDeviceLocation, needsLocationExplanation } from "@/lib/device-location";
import { reverseGeocode, searchPlaces, type GeocodedPlace } from "@/services/geocoding";
import type { MapEvent, MapFrameProps } from "../location-picker/map-types";
import { LocationPicker } from "../location-picker/location-picker";

// Peta native/WebView diganti pembangkit event palsu agar picker bisa dites tanpa runtime native.
let emit: (event: MapEvent) => void = () => undefined;
jest.mock("../location-picker/map-frame", () => {
  const { forwardRef, useImperativeHandle } = require("react");
  return {
    MapFrame: forwardRef(function MapFrame({ onEvent }: MapFrameProps, ref: unknown) {
      useImperativeHandle(ref, () => ({ focus: jest.fn() }));
      emit = onEvent;
      return null;
    }),
  };
});
jest.mock("@/lib/device-location", () => ({ getDeviceLocation: jest.fn(), needsLocationExplanation: jest.fn(async () => false) }));
jest.mock("@/services/geocoding", () => ({ searchPlaces: jest.fn(), reverseGeocode: jest.fn() }));

const search = searchPlaces as jest.Mock;
const reverse = reverseGeocode as jest.Mock;
const locate = getDeviceLocation as jest.Mock;
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const place: GeocodedPlace = { point: { lat: -6.2, lng: 106.8 }, title: "Monas", address: "Jakarta Pusat", cityNames: ["Jakarta"] };

const setup = async (props: Partial<React.ComponentProps<typeof LocationPicker>> = {}) => {
  const onConfirm = jest.fn();
  const onClose = jest.fn();
  await render(<SafeAreaProvider initialMetrics={metrics}><LocationPicker onConfirm={onConfirm} onClose={onClose} {...props} /></SafeAreaProvider>);
  return { onConfirm, onClose };
};
const ready = (zoom = 17) => act(async () => { emit({ type: "ready" }); emit({ type: "move", lat: -6.2, lng: 106.8, zoom }); });
const typeSearch = async (text: string) => {
  await fireEvent.changeText(screen.getByLabelText("Cari alamat"), text);
  await fireEvent.press(screen.getByText("Cari"));
  await act(async () => {});
};

describe("LocationPicker", () => {
  it("menjelaskan penggunaan lokasi sebelum meminta izin", async () => {
    (needsLocationExplanation as jest.Mock).mockResolvedValueOnce(true);
    locate.mockResolvedValue({ point: { lat: -6.2, lng: 106.8 } });
    await setup();
    await fireEvent.press(screen.getByLabelText("Lokasi saya"));
    expect(await screen.findByText("Izinkan akses lokasi?")).toBeTruthy();
    expect(screen.getByText(/Koordinatnya dikirim ke Photon/)).toBeTruthy();
    expect(locate).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("btn-location-allow"));
    expect(locate).toHaveBeenCalledTimes(1);
  });

  it("izin diblokir menawarkan Buka Pengaturan", async () => {
    const open = jest.spyOn(Linking, "openSettings").mockResolvedValue(undefined as never);
    locate.mockResolvedValue({ failure: "blocked" });
    await setup();
    await fireEvent.press(screen.getByLabelText("Lokasi saya"));
    await fireEvent.press(await screen.findByTestId("btn-location-settings"));
    expect(open).toHaveBeenCalled();
  });

  beforeEach(() => { jest.clearAllMocks(); reverse.mockResolvedValue(undefined); });

  it("awalnya memuat peta dan tombol konfirmasi meminta memilih titik", async () => {
    await setup();
    expect(screen.getByText("Memuat peta…")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cari alamat atau pilih titik" })).toBeDisabled();
  });

  it("tombol Kembali memanggil onClose", async () => {
    const { onClose } = await setup();
    await fireEvent.press(screen.getByLabelText("Kembali ke alamat"));
    expect(onClose).toHaveBeenCalled();
  });

  it("tombol Cari nonaktif sampai minimal 3 karakter", async () => {
    await setup();
    await fireEvent.changeText(screen.getByLabelText("Cari alamat"), "ab");
    expect(screen.getByRole("button", { name: "Cari" })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText("Cari alamat"), "abc");
    expect(screen.getByRole("button", { name: "Cari" })).not.toBeDisabled();
  });

  it("hasil pencarian tampil dan memilihnya menyiapkan konfirmasi dengan tempat tersebut", async () => {
    search.mockResolvedValue([place]);
    const { onConfirm } = await setup();
    await typeSearch("monas");
    expect(search).toHaveBeenCalledWith("monas");
    await fireEvent.press(screen.getByText("Monas"));
    expect(screen.queryByText("Jakarta Pusat")).toBeNull();
    await fireEvent.press(screen.getByText("Pakai titik ini"));
    await act(async () => {});
    expect(onConfirm).toHaveBeenCalledWith({ lat: -6.2, lng: 106.8 }, place);
    expect(reverse).not.toHaveBeenCalled();
  });

  it("pencarian kosong menampilkan pesan tidak ditemukan", async () => {
    search.mockResolvedValue([]);
    await setup();
    await typeSearch("zzzzz");
    expect(screen.getByText("Alamat tidak ditemukan. Coba kata kunci lain.")).toBeTruthy();
  });

  it("pencarian gagal menampilkan pesan error", async () => {
    search.mockRejectedValue(new Error("x"));
    await setup();
    await typeSearch("monas");
    expect(screen.getByText("Pencarian alamat gagal. Coba lagi.")).toBeTruthy();
  });

  it("Lokasi saya berhasil mengaktifkan konfirmasi dan memakai reverse geocode", async () => {
    locate.mockResolvedValue({ point: { lat: -6.3, lng: 106.9 } });
    reverse.mockResolvedValue(place);
    const { onConfirm } = await setup();
    await fireEvent.press(screen.getByLabelText("Lokasi saya"));
    await act(async () => {});
    await fireEvent.press(screen.getByText("Pakai titik ini"));
    await act(async () => {});
    expect(reverse).toHaveBeenCalledWith({ lat: -6.3, lng: 106.9 });
    expect(onConfirm).toHaveBeenCalledWith({ lat: -6.3, lng: 106.9 }, place);
  });

  it.each([
    ["disabled", "Aktifkan layanan lokasi perangkat atau cari alamat."],
    ["denied", "Izinkan akses lokasi perangkat atau cari alamat."],
    ["blocked", "Aktifkan izin lokasi di pengaturan perangkat atau cari alamat."],
    ["failed", "Lokasi saat ini belum bisa didapat. Coba lagi atau cari alamat."],
  ])("lokasi gagal (%s) menampilkan pesan", async (failure, text) => {
    locate.mockResolvedValue({ failure });
    await setup();
    await fireEvent.press(screen.getByLabelText("Lokasi saya"));
    await act(async () => {});
    expect(screen.getByText(text)).toBeTruthy();
  });

  it("peta siap tapi terlalu jauh: konfirmasi meminta perbesar peta", async () => {
    await setup({ value: { lat: -6.2, lng: 106.8 } });
    await ready(10);
    expect(screen.getByRole("button", { name: "Perbesar peta dulu" })).toBeDisabled();
  });

  it("peta siap dengan zoom cukup: konfirmasi aktif dan menampilkan koordinat", async () => {
    const { onConfirm } = await setup({ value: { lat: -6.2, lng: 106.8 } });
    await ready(17);
    expect(screen.getByText(/-6\.2/)).toBeTruthy();
    await fireEvent.press(screen.getByText("Pakai titik ini"));
    await act(async () => {});
    expect(onConfirm).toHaveBeenCalledWith({ lat: -6.2, lng: 106.8 }, undefined);
  });

  it("peta gagal dimuat menampilkan error dan bisa dimuat ulang", async () => {
    await setup();
    await act(async () => { emit({ type: "error" }); });
    expect(screen.getByText("Peta belum bisa dimuat")).toBeTruthy();
    await fireEvent.press(screen.getByText("Muat ulang peta"));
    expect(screen.getByText("Memuat peta…")).toBeTruthy();
  });

  it("peta yang tak kunjung siap dianggap gagal setelah 15 detik", async () => {
    jest.useFakeTimers();
    try {
      await setup();
      await act(async () => { await jest.advanceTimersByTimeAsync(15_100); });
      expect(screen.getByText("Peta belum bisa dimuat")).toBeTruthy();
    } finally { jest.useRealTimers(); }
  });

  it("atribusi OpenStreetMap membuka tautan", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await setup();
    await fireEvent.press(screen.getByText("Pencarian alamat © OpenStreetMap contributors"));
    expect(open).toHaveBeenCalledWith("https://www.openstreetmap.org/copyright");
    open.mockRestore();
  });
});
