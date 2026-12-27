import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Home from "@/app/(main)/home";
import { SettlementList } from "@/components/home";
import { account } from "@/services/account";
import { home } from "@/services/home";
import { payments } from "@/services/payments";
import { settlements, settlementsForDay } from "@/services/settlements";
import { useUiStore } from "@/store/ui-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
}));
jest.mock("@/services/home", () => ({ home: { load: jest.fn() } }));
jest.mock("@/services/account", () => ({ account: { revenue: jest.fn() } }));
jest.mock("@/services/outlets", () => ({ outlets: { list: jest.fn(async () => []) } }));
jest.mock("@/services/settlements", () => ({ settlements: { list: jest.fn(), upcoming: jest.fn() }, settlementsForDay: jest.fn() }));
jest.mock("@/services/http", () => ({ ...jest.requireActual("@/services/http"), useMock: true }));

const load = home.load as jest.Mock;
const revenue = account.revenue as jest.Mock;
const list = settlements.list as jest.Mock;
const forDay = settlementsForDay as jest.Mock;
const upcoming = settlements.upcoming as jest.Mock;

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

async function setup() {
  const { client, wrapper } = createQueryWrapper();
  await render(<SafeAreaProvider initialMetrics={metrics}><Home /></SafeAreaProvider>, { wrapper });
  return client;
}

beforeEach(() => {
  jest.clearAllMocks();
  useUiStore.setState({ balanceVisible: true });
  jest.spyOn(payments, "list").mockResolvedValue({ data: [], meta: { totalPages: 0, total: 0 } });
  load.mockResolvedValue({ payments: [], unread: 0, posActive: false });
  revenue.mockResolvedValue({ todayTotal: 150000, todayCount: 3, daily: [] });
  list.mockResolvedValue({ data: [], meta: { total: 0 } });
  upcoming.mockResolvedValue({ nextSettlementAt: "2026-12-23T10:00:00Z", pendingNet: 0, pendingCount: 0, pendingMdr: 0, scheduleWib: [] });
});

describe("Beranda: muat pertama", () => {
  it("menampilkan indikator, bukan teks kosong, selama transaksi belum datang", async () => {
    load.mockReturnValue(new Promise(() => undefined));
    await setup();
    expect(screen.getByTestId("home-loading")).toBeTruthy();
    expect(screen.queryByText("Belum ada transaksi")).toBeNull();
    expect(screen.queryByText("Data transaksi belum tersedia")).toBeNull();
  });
});

describe("Beranda: pembayaran perlu ditinjau", () => {
  const review = (id: string, outletId: string | null) => ({ id, status: "NEEDS_REVIEW", outlet: outletId ? { id: outletId, name: outletId } : null });

  it("menampilkan jumlah dan membuka Riwayat yang tersaring", async () => {
    jest.spyOn(payments, "list").mockResolvedValue({ data: [review("a", null), review("b", "o2")], meta: { totalPages: 1, total: 2 } } as never);
    await setup();
    await fireEvent.press(await screen.findByText("Perlu ditinjau (2)"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/transactions", params: { status: "NEEDS_REVIEW" } });
  });

  it("gagal dimuat tidak menggagalkan Beranda", async () => {
    jest.spyOn(payments, "list").mockRejectedValue(new Error("x"));
    await setup();
    expect(await screen.findByText("Belum ada transaksi")).toBeTruthy();
    expect(screen.queryByTestId("needs-review")).toBeNull();
  });
});

describe("Beranda: query settlement", () => {
  it("tab Transaksi tidak memuat riwayat settlement dan tidak menimbulkan query galat", async () => {
    const client = await setup();
    await screen.findByText("Belum ada transaksi");
    expect(list).not.toHaveBeenCalled();
    expect(client.getQueryCache().getAll().filter((query) => query.state.status === "error")).toEqual([]);
  });

  it("membuka tab Settlement memuat riwayatnya", async () => {
    await setup();
    await screen.findByText("Belum ada transaksi");
    await fireEvent.press(screen.getByText("Settlement"));
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Belum ada settlement berhasil")).toBeTruthy();
  });
});

describe("Beranda: angka settlement", () => {
  const item = (id: string, over: object) => ({
    id, status: "SUCCESS", netAmount: 0, transactionCount: 1, outlet: null, periodEnd: "2026-12-23T04:00:00Z", createdAt: "2026-12-23T04:00:00Z", ...over,
  });
  const openTab = async (settled: object[], recent: object[] = settled) => {
    list.mockImplementation(async ({ status }) => ({ data: status ? settled.slice(0, 1) : recent, meta: { total: 1 } }));
    await setup();
    await fireEvent.press(screen.getByText("Settlement"));
  };

  it("menjumlahkan semua jadwal berhasil di tanggal yang disebut, tanpa yang gagal", async () => {
    const day = [
      item("a", { netAmount: 50_020, transactionCount: 2, periodEnd: "2026-12-23T07:00:00Z" }),
      item("b", { netAmount: 26_000, transactionCount: 1 }),
      item("c", { netAmount: 99_000, transactionCount: 9, status: "FAILED" }),
    ];
    forDay.mockResolvedValue(day);
    await openTab(day);
    expect(await screen.findByText("Rp76.020")).toBeTruthy();
    expect(screen.getByText("3 transaksi")).toBeTruthy();
    expect(forDay).toHaveBeenCalledWith(null, "2026-12-23", expect.any(Date));
  });

  it("menyebut pencairan berikutnya besok setelah jadwal terakhir", async () => {
    upcoming.mockResolvedValue({
      nextSettlementAt: `${new Date(Date.now() + 86_400_000 + 7 * 3_600_000).toISOString().slice(0, 10)}T01:00:00Z`,
      pendingNet: 0, pendingCount: 0, pendingMdr: 0, scheduleWib: [],
    });
    await openTab([]);
    expect(await screen.findByText("Pencairan berikutnya besok, 08.00 WIB")).toBeTruthy();
  });

  it.each([
    ["hari ini", 0, "/settlements"],
    ["kemarin", 1, { pathname: "/settlements", params: { day: "yesterday" } }],
    ["lebih lama", 3, { pathname: "/settlements/[id]", params: { id: "f" } }],
  ])("pemberitahuan gagal %s membuka tujuan yang memuatnya", async (_label, days, target) => {
    const at = new Date(Date.now() - days * 86_400_000).toISOString();
    await openTab([], [item("f", { status: "FAILED", periodEnd: at, createdAt: at })]);
    await fireEvent.press(await screen.findByTestId("failed-settlements"));
    expect(router.push).toHaveBeenCalledWith(target);
  });
});

describe("Beranda: sembunyikan saldo", () => {
  it("tombol mata menyamarkan nominal dan menyimpan pilihannya", async () => {
    await setup();
    expect(await screen.findByText(/Rp\s?150\.000/)).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Sembunyikan nominal" }));
    expect(screen.queryByText(/Rp\s?150\.000/)).toBeNull();
    expect(screen.getAllByText("Rp••••••").length).toBeGreaterThan(0);
    expect(useUiStore.getState().balanceVisible).toBe(false);

    await fireEvent.press(screen.getByRole("button", { name: "Tampilkan nominal" }));
    expect(screen.getByText(/Rp\s?150\.000/)).toBeTruthy();
  });

  it("pilihan yang sama berlaku di daftar settlement layar lain", async () => {
    useUiStore.setState({ balanceVisible: false });
    await render(<SettlementList items={[{ id: "s1", netAmount: 98000, status: "SUCCESS", periodEnd: "2026-12-23T03:00:00Z", createdAt: "2026-12-23T03:00:00Z", transactionCount: 1, outlet: null } as never]} onPress={jest.fn()} />);
    expect(screen.getByText("Rp••••••")).toBeTruthy();
    expect(screen.queryByText(/98\.000/)).toBeNull();
  });
});
