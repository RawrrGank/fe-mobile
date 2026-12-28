import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Transactions from "@/app/(main)/transactions/index";
import { oldestDate } from "@/components/reports/period";
import { payments, type PaymentDetail } from "@/services/payments";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

const mockFlags = { search: true };
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
  useLocalSearchParams: () => ({}),
}));
jest.mock("@/services/payments", () => {
  const actual = jest.requireActual("@/services/payments");
  return Object.defineProperty({ ...actual }, "paymentSearchEnabled", { get: () => mockFlags.search });
});

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = () => render(<SafeAreaProvider initialMetrics={metrics}><Transactions /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
const find = async (text: string) => {
  await fireEvent.changeText(screen.getByTestId("input-search-payment"), text);
  await fireEvent.press(screen.getByTestId("btn-search-payment"));
};
const payment = (id: string): PaymentDetail => ({
  id, amount: 45_000, status: "SUCCESS", source: "STATIC_QRIS", method: "QRIS", outlet: null, createdAt: "2026-09-01T03:00:00Z",
});

beforeEach(() => { mockFlags.search = true; });
afterEach(() => jest.restoreAllMocks());

describe("Riwayat: pencarian (T5)", () => {
  it("menemukan transaksi yang lebih lama dari 30 hari lewat nomor referensi", async () => {
    await open();
    await find("ref-old-100");
    expect(await screen.findByTestId("trx-old-100")).toBeTruthy();
    expect(screen.getByTestId("search-summary")).toHaveTextContent('1 transaksi cocok dengan "ref-old-100"');
  });

  it("menghapus pencarian mengembalikan daftar biasa", async () => {
    await open();
    await find("137.500");
    expect(await screen.findByTestId("trx-old-45")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-clear-search"));
    await waitFor(() => expect(screen.queryByTestId("search-summary")).toBeNull());
    expect(await screen.findByTestId("trx-TRX0")).toBeTruthy();
  });

  it("isian terlalu pendek ditolak tanpa memanggil API pencarian", async () => {
    await open();
    await find("ab");
    expect(screen.getByText(/minimal 4 karakter/)).toBeTruthy();
    expect(screen.queryByTestId("search-summary")).toBeNull();
  });

  it("tanpa hasil: menawarkan pencarian di Dalam pemeriksaan", async () => {
    await open();
    await find("47000");
    await fireEvent.press(await screen.findByTestId("btn-search-review"));
    expect(await screen.findByTestId("trx-other-review-no-outlet")).toBeTruthy();
  });

  it("tanggal bebas dikirim sebagai dateFrom dan dateTo", async () => {
    const list = jest.spyOn(payments, "list");
    await open();
    await fireEvent.press(screen.getByTestId("chip-period"));
    await fireEvent.press(screen.getByText("Pilih tanggal…"));
    for (let i = 0; i < 6; i += 1) await fireEvent.press(screen.getByTestId("cal-prev"));
    const day = oldestDate();
    await fireEvent.press(screen.getByTestId(`cal-${day}`));
    await fireEvent.press(screen.getByTestId("btn-apply-range"));
    await waitFor(() => expect(list).toHaveBeenCalledWith(expect.objectContaining({ dateFrom: day, dateTo: day, status: "SUCCESS" })));
  });
});

describe("Riwayat: pencarian sebelum backend siap", () => {
  beforeEach(() => { mockFlags.search = false; });

  it("nominal: semua halaman diperiksa sebelum hasil dianggap lengkap", async () => {
    const list = jest.spyOn(payments, "list").mockImplementation(async ({ page, amount }) => (
      { data: amount && page === 3 ? [payment("lama")] : [], meta: { totalPages: amount ? 3 : 1 } }));
    await open();
    await find("45000");
    expect(await screen.findByTestId("trx-lama")).toBeTruthy();
    expect(list.mock.calls.filter(([query]) => query.amount === 45_000).map(([query]) => query.page)).toEqual([1, 2, 3]);
  });

  it("berhenti setelah 20 halaman dan tidak menyebut hasilnya kosong", async () => {
    const list = jest.spyOn(payments, "list").mockImplementation(async ({ amount }) => ({ data: [], meta: { totalPages: amount ? 50 : 1 } }));
    const pages = () => list.mock.calls.filter(([query]) => query.amount).length;
    await open();
    await find("45000");
    const more = await screen.findByText("Cari di transaksi lebih lama");
    expect(pages()).toBe(20);
    expect(screen.queryByText(/Tidak ada transaksi/)).toBeNull();
    await fireEvent.press(more);
    await waitFor(() => expect(pages()).toBe(40));
  });

  it("galat di tengah pemeriksaan tampil dan bisa dilanjutkan", async () => {
    let fail = true;
    jest.spyOn(payments, "list").mockImplementation(async ({ page, amount }) => {
      if (amount && page === 2 && fail) throw new Error("Server sibuk.");
      return { data: amount && page === 2 ? [payment("lama")] : [], meta: { totalPages: amount ? 2 : 1 } };
    });
    await open();
    await find("45000");
    expect(await screen.findByText("Server sibuk.")).toBeTruthy();
    expect(screen.queryByText(/Tidak ada transaksi/)).toBeNull();
    fail = false;
    await act(async () => { await fireEvent.press(screen.getByText("Coba Lagi")); });
    expect(await screen.findByTestId("trx-lama")).toBeTruthy();
  });

  it("nomor referensi: dijelaskan belum tersedia, tidak menampilkan semua transaksi", async () => {
    const list = jest.spyOn(payments, "list");
    await open();
    expect(screen.getByPlaceholderText("Nominal atau ID transaksi")).toBeTruthy();
    await find("REF-123");
    expect(await screen.findByText("Nomor referensi belum bisa dicari")).toBeTruthy();
    expect(list.mock.calls.some(([query]) => query.reference)).toBe(false);
  });
});
