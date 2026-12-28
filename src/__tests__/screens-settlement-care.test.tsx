import { fireEvent, render, screen } from "@testing-library/react-native";
import { setStringAsync } from "expo-clipboard";
import { router } from "expo-router";
import { Linking } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Help from "@/app/(main)/help/index";
import SettlementDetailScreen from "@/app/(main)/settlements/[id]";
import { settlements, type SettlementDetail } from "@/services/settlements";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

const mockFlags = { tickets: false };
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({ id: "STL-1" }),
}));
jest.mock("@/services/support", () =>
  Object.defineProperty({ ...jest.requireActual("@/services/support") }, "supportTicketsEnabled", { get: () => mockFlags.tickets }));

const failed: SettlementDetail = {
  id: "STL-1", outlet: { id: "o1", name: "Kopi & Teh Kemang" } as SettlementDetail["outlet"], status: "FAILED",
  createdAt: "2026-12-28T07:00:00.000Z", periodStart: "2026-12-28T04:00:00.000Z", periodEnd: "2026-12-28T07:00:00.000Z",
  accountNumberMasked: "******7890", accountHolderName: "Sari Dewi", failureReason: "Rekening pencairan nonaktif.",
  transactionCount: 1, grossAmount: 100_000, mdrAmount: 0, netAmount: 100_000, payments: [],
};
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const show = (element: React.ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
const openSheet = async () => {
  await show(<SettlementDetailScreen />);
  await fireEvent.press(await screen.findByTestId("btn-settlement-care"));
};

let openURL: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  mockFlags.tickets = false;
  openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  jest.spyOn(settlements, "detail").mockResolvedValue(failed);
  jest.spyOn(settlements, "upcoming").mockRejectedValue(new Error("offline"));
});
afterEach(() => jest.restoreAllMocks());

describe("Settlement gagal: Hubungi Merchant Care", () => {
  it("tanpa fitur pengaduan tetap bisa menelepon", async () => {
    await openSheet();
    expect(screen.queryByTestId("care-ticket")).toBeNull();
    await fireEvent.press(screen.getByTestId("care-phone"));
    expect(openURL).toHaveBeenCalledWith("tel:1500146");
  });

  it("email terisi data settlement, tanpa data rekening", async () => {
    await openSheet();
    await fireEvent.press(screen.getByTestId("care-email"));
    const url = new URL(openURL.mock.calls[0][0]);
    expect(url.pathname).toBe("merchantcare@bni.co.id");
    expect(url.searchParams.get("subject")).toBe("Settlement gagal STL-1");
    const body = url.searchParams.get("body")!;
    expect(body).toContain("Outlet: Kopi & Teh Kemang\n");
    expect(body).toContain("Rp100.000");
    expect(body).not.toMatch(/7890|Sari Dewi/);
  });

  it("menyalin ringkasan untuk dibacakan", async () => {
    await openSheet();
    await fireEvent.press(screen.getByTestId("care-copy"));
    expect(setStringAsync).toHaveBeenCalledWith(expect.stringContaining("ID settlement: STL-1"));
    expect(await screen.findByText("Ringkasan disalin")).toBeTruthy();
  });

  it("perangkat tanpa telepon mendapat petunjuk, bukan tombol yang diam", async () => {
    openURL.mockRejectedValue(new Error("no handler"));
    await openSheet();
    await fireEvent.press(screen.getByTestId("care-phone"));
    expect(await screen.findByText(/Hubungi 1500146 dari ponsel lain/)).toBeTruthy();
  });

  it("dengan fitur pengaduan: form terbuka berisi settlement ini dan dialog tertutup", async () => {
    mockFlags.tickets = true;
    await openSheet();
    await fireEvent.press(screen.getByTestId("care-ticket"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/help/new", params: {
      category: "SETTLEMENT", description: "Settlement gagal, ID STL-1, outlet Kopi & Teh Kemang. ",
    } });
    expect(screen.queryByTestId("care-phone")).toBeNull();
  });
});

it.each([true, false])("Bantuan menampilkan kontak Merchant Care (pengaduan: %s)", async (tickets) => {
  mockFlags.tickets = tickets;
  await show(<Help />);
  await fireEvent.press(await screen.findByTestId("care-email"));
  expect(openURL).toHaveBeenCalledWith("mailto:merchantcare@bni.co.id?subject=Bantuan%20wondr%20Merchant");
  expect(screen.queryByTestId("care-copy")).toBeNull();
});
