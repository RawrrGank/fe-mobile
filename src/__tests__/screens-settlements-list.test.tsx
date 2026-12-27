import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import SettlementList from "@/app/(main)/settlements/index";
import { settlements, settlementsForDay } from "@/services/settlements";
import { useOutletStore } from "@/store/outlet-store";
import type { Settlement } from "@/types";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true), setParams: jest.fn() },
  useFocusEffect: jest.fn(),
  useIsFocused: jest.fn(() => true),
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock("@/components/pos/sales/controls", () => ({ OutletChip: () => null, SectionBand: () => null }));
jest.mock("@/services/settlements", () => ({
  settlements: { upcoming: jest.fn() },
  settlementsForDay: jest.fn(),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const renderScreen = () => render(<SafeAreaProvider initialMetrics={metrics}><SettlementList /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });

const forDay = settlementsForDay as jest.Mock;
const upcoming = settlements.upcoming as jest.Mock;

const failed = (outletName: string, net: number): Settlement => ({
  id: `s-${outletName}`, outlet: { id: outletName, name: outletName }, status: "FAILED", netAmount: net, transactionCount: 1,
  periodEnd: "2026-12-23T04:00:00Z", createdAt: "2026-12-23T04:00:00Z", failureReason: "x",
}) as Settlement;
const upcomingFor = (net: number) => ({
  scheduleWib: ["08:00", "11:00", "14:00", "17:00", "20:00"], nextSettlementAt: "2026-12-23T07:00:00Z", lastSettlementRunAt: null,
  account: null, pendingCount: 2, pendingGross: net, pendingMdr: 0, pendingNet: net, byOutlet: [],
});
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
};

beforeEach(async () => {
  jest.clearAllMocks();
  // 23 Des 2026 12.00 WIB; kemarin = 22 Des.
  jest.useFakeTimers({ now: new Date("2026-12-23T05:00:00Z"), doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
  await act(async () => { useOutletStore.setState({ selectedOutletId: "o1" }); });
});
afterEach(() => {
  jest.useRealTimers();
  useOutletStore.setState({ selectedOutletId: null });
});

describe("layar Settlement", () => {
  it("Hari ini memuat settlement hari WIB ini untuk outlet aktif beserta jadwal berikutnya", async () => {
    forDay.mockResolvedValue([failed("Kemang", 50_000)]);
    upcoming.mockResolvedValue(upcomingFor(75_000));
    await renderScreen();
    expect(await screen.findByText(/Gagal cair · Kemang/)).toBeTruthy();
    expect(forDay).toHaveBeenCalledWith("o1", "2026-12-23", expect.any(Date));
    expect(upcoming).toHaveBeenCalledWith("o1", expect.any(Date));
    expect(screen.getByText("Rp75.000")).toBeTruthy();
  });

  it("Kemarin memuat tanggal kemarin dan tidak meminta jadwal berikutnya", async () => {
    forDay.mockResolvedValue([]);
    upcoming.mockResolvedValue(upcomingFor(75_000));
    await renderScreen();
    await screen.findByText("Sudah cair hari ini");
    await fireEvent.press(screen.getByText("Kemarin"));
    expect(await screen.findByText("Cair kemarin")).toBeTruthy();
    expect(forDay).toHaveBeenLastCalledWith("o1", "2026-12-22", expect.any(Date));
    expect(upcoming).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/transaksi menunggu/)).toBeNull();
    expect(screen.getByText("Belum ada pencairan kemarin.")).toBeTruthy();
  });

  it("setelah jadwal terakhir, pencairan berikutnya disebut besok dan jadwal hari ini tetap berisi hasil", async () => {
    jest.setSystemTime(new Date("2026-12-23T16:49:00Z")); // 23.49 WIB
    const paid = { ...failed("Kemang", 18_500), status: "SUCCESS", failureReason: null, periodEnd: "2026-12-23T13:00:00Z" } as Settlement;
    forDay.mockResolvedValue([paid]);
    upcoming.mockResolvedValue({ ...upcomingFor(75_000), nextSettlementAt: "2026-12-24T01:00:00Z" });
    await renderScreen();
    expect(await screen.findByText("Berikutnya besok, 08.00 WIB")).toBeTruthy();
    expect(screen.queryByText(/· Berikutnya/)).toBeNull();
    expect(screen.queryByText("Belum berjalan")).toBeNull();
    expect(screen.getByText("Rp18.500 cair")).toBeTruthy();
  });

  it("parameter day=yesterday langsung membuka Kemarin", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValueOnce({ day: "yesterday" });
    forDay.mockResolvedValue([failed("Kemang", 50_000)]);
    await renderScreen();
    expect(await screen.findByText("Cair kemarin")).toBeTruthy();
    expect(screen.getByText(/ikut jadwal berikutnya setelah rekening diperbaiki/)).toBeTruthy();
  });

  it("respons outlet lama yang terlambat tidak menimpa data outlet aktif", async () => {
    const old = deferred<Settlement[]>();
    forDay.mockImplementation((outletId: string) =>
      outletId === "o1" ? old.promise : Promise.resolve([failed("Outlet Baru", 20_000)]));
    upcoming.mockImplementation(async (outletId: string) => upcomingFor(outletId === "o1" ? 111_000 : 222_000));

    await renderScreen();
    await act(async () => { useOutletStore.getState().select("o2"); });
    expect(await screen.findByText(/Gagal cair · Outlet Baru/)).toBeTruthy();

    await act(async () => { old.resolve([failed("Outlet Lama", 99_000)]); });
    expect(screen.getByText(/Gagal cair · Outlet Baru/)).toBeTruthy();
    expect(screen.queryByText(/Outlet Lama/)).toBeNull();
    expect(screen.getByText("Rp222.000")).toBeTruthy();
    expect(screen.queryByText("Rp111.000")).toBeNull();
  });

  it("gagal memuat menampilkan pesan dan Coba lagi memuat ulang", async () => {
    forDay.mockRejectedValueOnce(new Error("Jaringan putus")).mockResolvedValue([]);
    upcoming.mockResolvedValue(upcomingFor(0));
    await renderScreen();
    expect(await screen.findByText("Jaringan putus")).toBeTruthy();
    await fireEvent.press(screen.getByText("Coba lagi"));
    await waitFor(() => expect(screen.queryByText("Jaringan putus")).toBeNull());
    expect(forDay).toHaveBeenCalledTimes(2);
  });
});
