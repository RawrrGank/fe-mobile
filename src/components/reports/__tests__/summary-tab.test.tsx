import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { analytics } from "@/services/analytics";
import { reports } from "@/services/reports";
import { pos } from "@/services/pos";
import { periodRanges } from "../period";
import { SummaryTab } from "../summary-tab";

jest.mock("@/services/analytics", () => ({
  analytics: { revenue: jest.fn(), bySource: jest.fn(), busyHours: jest.fn() },
}));
jest.mock("@/services/reports", () => ({ reports: { sales: jest.fn() } }));
jest.mock("@/services/pos", () => ({ pos: { lowStock: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const mocked = {
  revenue: analytics.revenue as jest.Mock,
  bySource: analytics.bySource as jest.Mock,
  busyHours: analytics.busyHours as jest.Mock,
  sales: reports.sales as jest.Mock,
  lowStock: pos.lowStock as jest.Mock,
};
const ranges = periodRanges("7d", new Date("2026-12-23T05:00:00Z"));

const setup = (props: { posActive?: boolean; onOpenSales?: () => void } = {}) =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <SummaryTab ranges={ranges} outletId={null} posActive={props.posActive ?? false} wide={false} onOpenSales={props.onOpenSales ?? (() => undefined)} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );

describe("SummaryTab", () => {
  beforeEach(() => {
    Object.values(mocked).forEach((m) => m.mockReset());
    mocked.bySource.mockResolvedValue({ staticQris: { total: 0, count: 0 }, receivePayment: { total: 0, count: 0 }, pos: { total: 0, count: 0 } });
    mocked.busyHours.mockResolvedValue({ ...ranges.range, hours: [] });
    mocked.sales.mockResolvedValue(null);
    mocked.lowStock.mockResolvedValue([]);
  });

  it("menampilkan indikator muat saat data belum datang", async () => {
    mocked.revenue.mockReturnValue(new Promise(() => undefined));
    await setup();
    expect(screen.getByLabelText("Memuat uang masuk")).toBeTruthy();
  });

  it("error menampilkan pesan dan bisa dicoba lagi", async () => {
    mocked.revenue.mockRejectedValueOnce(new Error("Koneksi gagal"));
    await setup();
    expect(await screen.findByText("Uang masuk gagal dimuat")).toBeTruthy();
    expect(screen.getByText("Koneksi gagal")).toBeTruthy();
    mocked.revenue.mockResolvedValue({ daily: [] });
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(await screen.findByText("Belum ada uang masuk QRIS")).toBeTruthy();
  });

  it("data kosong menampilkan keadaan kosong tanpa nominal", async () => {
    mocked.revenue.mockResolvedValue({ daily: [{ date: "2026-12-22", total: 0, count: 0 }] });
    await setup();
    expect(await screen.findByText("Belum ada uang masuk QRIS")).toBeTruthy();
    expect(screen.queryByText("Rp0")).toBeNull();
  });

  it("data berisi: total dari daily, jumlah transaksi, dan rata-rata", async () => {
    mocked.revenue.mockResolvedValue({
      daily: [
        { date: "2026-12-21", total: 100000, count: 2 },
        { date: "2026-12-22", total: 200000, count: 4 },
      ],
    });
    await setup();
    expect(await screen.findByText("Uang masuk QRIS")).toBeTruthy();
    expect(screen.getByText("Rp300.000")).toBeTruthy();
    expect(screen.getByLabelText("Transaksi QRIS 6")).toBeTruthy();
    expect(screen.getByLabelText("Rata-rata Rp50.000")).toBeTruthy();
    expect(screen.getByText("Sumber uang masuk")).toBeTruthy();
  });

  it("pembanding bulan sebelumnya gagal hanya menyembunyikan perbandingan", async () => {
    mocked.revenue
      .mockResolvedValueOnce({ daily: [{ date: "2026-12-22", total: 100000, count: 2 }] })
      .mockRejectedValue(new Error("x"));
    await setup();
    expect(await screen.findByText("Rp100.000")).toBeTruthy();
  });

  it("selisih dengan periode sebelumnya tampil sebagai persen", async () => {
    mocked.revenue
      .mockResolvedValueOnce({ daily: [{ date: "2026-12-22", total: 150000, count: 3 }] })
      .mockResolvedValue({ daily: [{ date: "2026-12-15", total: 100000, count: 2 }] });
    await setup();
    expect(await screen.findByText(/▲ 50,0% dari 7 hari sebelumnya/)).toBeTruthy();
  });

  it("POS aktif menampilkan tunai di kasir dan sorotan produk terlaris yang bisa diketuk", async () => {
    mocked.revenue.mockResolvedValue({ daily: [{ date: "2026-12-22", total: 100000, count: 2 }] });
    mocked.sales.mockResolvedValue({ cashTotal: 40000, netSales: 140000, topProducts: [{ name: "Kopi", quantity: 9, total: 90000 }] });
    const onOpenSales = jest.fn();
    await setup({ posActive: true, onOpenSales });
    expect(await screen.findByText("Kopi paling laku")).toBeTruthy();
    expect(screen.getByLabelText("Tunai di kasir Rp40.000")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("insight-product"));
    expect(onOpenSales).toHaveBeenCalledTimes(1);
  });

  it("jam ramai ditampilkan sebagai sorotan", async () => {
    mocked.revenue.mockResolvedValue({ daily: [{ date: "2026-12-22", total: 100000, count: 5 }] });
    mocked.busyHours.mockResolvedValue({ ...ranges.range, hours: [{ hour: 12, count: 3 }, { hour: 13, count: 2 }] });
    await setup();
    expect(await screen.findByText(/Ramai pukul/)).toBeTruthy();
    expect(screen.getByText("5 dari 5 transaksi")).toBeTruthy();
  });
});
