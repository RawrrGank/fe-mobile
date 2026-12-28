import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { setStringAsync } from "expo-clipboard";
import { router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Help from "@/app/(main)/help/index";
import TicketScreen from "@/app/(main)/help/[id]";
import NewTicket from "@/app/(main)/help/new";
import TransactionDetail from "@/app/(main)/transactions/[id]";
import { NetworkError } from "@/services/http";
import { support } from "@/services/support";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

const mockFlags = { tickets: true };
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({})),
  usePreventRemove: jest.fn(),
  Redirect: () => null,
}));
jest.mock("@/services/support", () =>
  Object.defineProperty({ ...jest.requireActual("@/services/support") }, "supportTicketsEnabled", { get: () => mockFlags.tickets }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = (element: React.ReactElement, params: Record<string, string> = {}) => {
  (useLocalSearchParams as jest.Mock).mockReturnValue(params);
  return render(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
};

/** Dua layar dirender berurutan; tunggu bawaan 1 detik terlalu ketat saat mesin sibuk. */
const slow = { timeout: 10_000 };

beforeEach(() => { jest.clearAllMocks(); mockFlags.tickets = true; });
afterEach(() => jest.restoreAllMocks());

describe("Bantuan", () => {
  it("menampilkan pengaduan dan jawaban pertanyaan umum", async () => {
    await open(<Help />);
    expect(await screen.findByTestId("ticket-ticket-1")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("faq-3"));
    expect(screen.getByText(/dananya ikut settlement berikutnya/)).toBeTruthy();
  });

  it("tanpa backend: tidak menawarkan pengaduan dan tidak memanggil API", async () => {
    mockFlags.tickets = false;
    const list = jest.spyOn(support, "list");
    await open(<Help />);
    expect(screen.queryByTestId("help-new-ticket")).toBeNull();
    expect(screen.getByText(/kanal resmi BNI/)).toBeTruthy();
    expect(list).not.toHaveBeenCalled();
  });
});

describe("Buat pengaduan", () => {
  const fill = async (text: string) => {
    await fireEvent.press(screen.getByLabelText("Jenis masalah"));
    await fireEvent.press(screen.getByText("Dibayar dua kali"));
    await fireEvent.changeText(screen.getByTestId("input-ticket-description"), text);
  };
  const send = () => fireEvent.press(screen.getByTestId("btn-send-ticket"));

  it("menyebut isian yang kurang dan tidak mengirim", async () => {
    const create = jest.spyOn(support, "create");
    await open(<NewTicket />);
    await send();
    expect(screen.getByText("Pilih jenis masalah.")).toBeTruthy();
    expect(screen.getByText(/minimal 10 karakter/)).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
  });

  it("mencoba lagi setelah koneksi putus memakai requestId yang sama; isi baru mendapat yang baru", async () => {
    const create = jest.spyOn(support, "create").mockRejectedValue(new NetworkError());
    await open(<NewTicket />);
    await fill("Pelanggan membayar dua kali");
    await send();
    expect(await screen.findByText(/Tidak bisa terhubung/)).toBeTruthy();
    await send();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    await fireEvent.changeText(screen.getByTestId("input-ticket-description"), "Pelanggan membayar tiga kali");
    await send();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(3));
    const [first, second, third] = create.mock.calls.map(([input]) => input.requestId);
    expect(second).toBe(first);
    expect(third).not.toBe(first);
    expect(usePreventRemove).toHaveBeenLastCalledWith(true, expect.any(Function));
  });

  it("dari transaksi: terkirim bersama ID-nya, lalu tampil di detail transaksi", async () => {
    await open(<NewTicket />, { paymentId: "TRX0" });
    await fill("Pelanggan membayar dua kali");
    await send();
    await waitFor(() => expect(router.replace).toHaveBeenCalled(), slow);
    const { params } = (router.replace as jest.Mock).mock.calls[0][0];
    await expect(support.detail(params.id)).resolves.toMatchObject({ category: "DOUBLE_PAYMENT", status: "OPEN", payment: { id: "TRX0" } });

    await screen.unmount();
    await open(<TransactionDetail />, { id: "TRX0" });
    expect(await screen.findByTestId(`ticket-${params.id}`, undefined, slow)).toBeTruthy();
    // Sudah ada pengaduan aktif, jadi tidak ditawari membuat yang kedua.
    expect(screen.queryByTestId("btn-report-transaction")).toBeNull();
  });
});

describe("Detail pengaduan", () => {
  it("balasan tampil dan status kembali diproses", async () => {
    await open(<TicketScreen />, { id: "ticket-1" });
    expect(await screen.findByText("Menunggu balasanmu")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("input-ticket-reply"), "Sudah, tetap tidak bunyi.");
    await fireEvent.press(screen.getByTestId("btn-send-reply"));
    expect(await screen.findByText("Diproses")).toBeTruthy();
    expect(screen.getByText("Sudah, tetap tidak bunyi.")).toBeTruthy();
    expect(screen.getByTestId("input-ticket-reply").props.value).toBe("");
  });

  it("pengaduan yang ditutup tidak bisa dibalas", async () => {
    const ticket = await support.detail("ticket-1");
    jest.spyOn(support, "detail").mockResolvedValue({ ...ticket, status: "CLOSED" });
    await open(<TicketScreen />, { id: "ticket-1" });
    expect(await screen.findByText(/sudah ditutup/)).toBeTruthy();
    expect(screen.queryByTestId("input-ticket-reply")).toBeNull();
  });
});

it("Detail Transaksi: ringkasan yang disalin memuat data transaksi saja, juga tanpa backend pengaduan", async () => {
  mockFlags.tickets = false;
  await open(<TransactionDetail />, { id: "TRX1" });
  await fireEvent.press(await screen.findByTestId("btn-copy-summary"));
  const text = (setStringAsync as jest.Mock).mock.calls[0][0] as string;
  expect(text.split("\n").map((line) => line.split(":")[0])).toEqual(["Nomor referensi", "ID transaksi", "Nominal", "Status", "Waktu", "Outlet"]);
  expect(text).toContain("Rp45.000");
  expect(screen.queryByTestId("btn-report-transaction")).toBeNull();
});
