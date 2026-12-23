import { router } from "expo-router";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { payments } from "@/services/payments";
import { useActiveQr, type ActiveQr } from "@/store/active-qr-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { PendingQrRow } from "../pending-qr-row";

jest.mock("expo-router", () => {
  const { useEffect } = require("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
    useIsFocused: () => true,
  };
});
jest.mock("@/services/payments", () => ({ payments: { detail: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const detail = payments.detail as jest.Mock;
const push = router.push as jest.Mock;
const NOW = new Date("2026-12-23T05:00:00Z").getTime();
const qr = (id: string, amount: number, secondsFromNow: number, outlet: ActiveQr["outlet"] = { id: "o1", name: "Cabang Kota", code: "OTL-1" }): ActiveQr => ({
  paymentId: id, amount, outlet, qrString: "000201", validityPeriod: new Date(NOW + secondsFromNow * 1000).toISOString(),
});

const setup = async (outletId?: string | null) => {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <PendingQrRow outletId={outletId} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
};

describe("PendingQrRow", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    detail.mockReset().mockResolvedValue({ status: "PENDING" });
    push.mockClear();
    useActiveQr.getState().reset();
  });
  afterEach(() => jest.useRealTimers());

  it("tanpa QR aktif tidak merender baris", async () => {
    await setup();
    expect(screen.queryByTestId("row-qr-menunggu")).toBeNull();
  });

  it("satu QR menampilkan nominal, outlet, dan sisa waktu, lalu membuka layar QR", async () => {
    useActiveQr.getState().add(qr("p1", 50000, 125));
    await setup();
    expect(screen.getByText("1 QR menunggu pembayaran")).toBeTruthy();
    expect(screen.getByText(/Rp\s?50\.000 · Cabang Kota · sisa 2:05/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("row-qr-menunggu"));
    expect(push).toHaveBeenCalledWith({ pathname: "/qr/[id]", params: { id: "p1" } });
  });

  it("beberapa QR menampilkan jumlah, yang paling cepat berakhir, dan membuka riwayat transaksi", async () => {
    useActiveQr.getState().add(qr("p1", 50000, 600));
    useActiveQr.getState().add(qr("p2", 20000, 30));
    await setup();
    expect(screen.getByText("2 QR menunggu pembayaran")).toBeTruthy();
    expect(screen.getByText(/Berakhir lebih dulu: Rp\s?20\.000 · Cabang Kota · sisa 0:30/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("row-qr-menunggu"));
    expect(push).toHaveBeenCalledWith("/transactions");
  });

  it("QR yang sudah kedaluwarsa tidak dihitung", async () => {
    useActiveQr.getState().add(qr("old", 10000, -5));
    await setup();
    expect(screen.queryByTestId("row-qr-menunggu")).toBeNull();
  });

  it("memfilter berdasarkan outlet yang dipilih", async () => {
    useActiveQr.getState().add(qr("a", 10000, 100, { id: "o1", name: "Kota", code: "OTL-1" }));
    useActiveQr.getState().add(qr("b", 20000, 100, { id: "o2", name: "Mall", code: "OTL-2" }));
    await setup("o2");
    expect(screen.getByText("1 QR menunggu pembayaran")).toBeTruthy();
    expect(screen.getByText(/Mall/)).toBeTruthy();
  });

  it("filter outlet tanpa QR cocok menyembunyikan baris", async () => {
    useActiveQr.getState().add(qr("a", 10000, 100, { id: "o1", name: "Kota", code: "OTL-1" }));
    await setup("o9");
    expect(screen.queryByTestId("row-qr-menunggu")).toBeNull();
  });

  it("hitung mundur berjalan tiap detik dan baris hilang saat habis", async () => {
    useActiveQr.getState().add(qr("p1", 50000, 3));
    await setup();
    expect(screen.getByText(/sisa 0:03/)).toBeTruthy();
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(screen.getByText(/sisa 0:02/)).toBeTruthy();
    await act(async () => { jest.advanceTimersByTime(2000); });
    expect(screen.queryByTestId("row-qr-menunggu")).toBeNull();
  });

  it("QR yang sudah dibayar di tempat lain dibuang dari store saat layar fokus", async () => {
    detail.mockResolvedValue({ status: "SUCCESS" });
    useActiveQr.getState().add(qr("p1", 50000, 300));
    await setup();
    // TanStack Query memberi tahu lewat setTimeout, jadi timer palsu harus dimajukan.
    await act(async () => { await jest.advanceTimersByTimeAsync(10); });
    expect(detail).toHaveBeenCalledWith("p1");
    expect(useActiveQr.getState().items).toHaveLength(0);
    expect(screen.queryByTestId("row-qr-menunggu")).toBeNull();
  });

  it("QR masih PENDING tetap dipertahankan", async () => {
    useActiveQr.getState().add(qr("p1", 50000, 300));
    await setup();
    await act(async () => { await Promise.resolve(); });
    expect(useActiveQr.getState().items).toHaveLength(1);
  });

  it("gagal mengecek status diabaikan tanpa menghapus QR", async () => {
    detail.mockRejectedValue(new Error("offline"));
    useActiveQr.getState().add(qr("p1", 50000, 300));
    await setup();
    await act(async () => { await Promise.resolve(); });
    expect(useActiveQr.getState().items).toHaveLength(1);
    expect(screen.getByTestId("row-qr-menunggu")).toBeTruthy();
  });
});
