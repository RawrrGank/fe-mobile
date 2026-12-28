import { fireEvent, render, screen } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import TransactionDetail from "@/app/(main)/transactions/[id]";
import Transactions from "@/app/(main)/transactions/index";
import { payments, type PaymentDetail } from "@/services/payments";
import { useOutletStore } from "@/store/outlet-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
  useLocalSearchParams: jest.fn(() => ({})),
  Redirect: () => null,
}));
jest.mock("@/services/outlets", () => ({
  ...jest.requireActual("@/services/outlets"),
  outlets: { list: jest.fn(async () => [{ id: "o1", name: "Kemang", status: "ACTIVE" }, { id: "o2", name: "Bintaro", status: "ACTIVE" }]), detail: jest.fn(async () => ({ nmid: "ID1" })) },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const payment = (id: string, over: Partial<PaymentDetail> = {}): PaymentDetail => ({
  id, amount: 47_000, status: "NEEDS_REVIEW", source: "TERIMA_PEMBAYARAN", method: "QRIS", outlet: null, createdAt: "2026-12-23T03:00:00Z", ...over,
});
const outlet = (id: string, name: string) => ({ id, name }) as PaymentDetail["outlet"];
const review = [payment("lost"), payment("mine", { outlet: outlet("o1", "Kemang") }), payment("other", { outlet: outlet("o2", "Bintaro") })];
const open = (element: React.ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });

let list: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  useOutletStore.setState({ selectedOutletId: "o1" });
  list = jest.spyOn(payments, "list").mockImplementation(async ({ status = "SUCCESS" }) => {
    const data = status === "NEEDS_REVIEW" ? review : [];
    return { data, meta: { totalPages: 1, total: data.length } };
  });
});
afterEach(() => {
  list.mockRestore();
  useOutletStore.setState({ selectedOutletId: null });
});

describe("Riwayat: pembayaran perlu ditinjau", () => {
  it("tersemat di atas daftar Berhasil, termasuk yang outletnya belum diketahui", async () => {
    await open(<Transactions />);
    expect(await screen.findByTestId("review-lost")).toBeTruthy();
    expect(screen.getByText(/Outlet belum diketahui/)).toBeTruthy();
    expect(screen.getByTestId("review-mine")).toBeTruthy();
    expect(screen.queryByTestId("review-other")).toBeNull();
    // Filter bawaan tetap Berhasil (QR-10).
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ status: "SUCCESS", outletId: "o1" }));
    await fireEvent.press(screen.getByTestId("review-lost"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/transactions/[id]", params: { id: "lost" } });
  });

  it("status=NEEDS_REVIEW dari Beranda memuat daftarnya tanpa filter outlet di server", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ status: "NEEDS_REVIEW" });
    await open(<Transactions />);
    expect(await screen.findByTestId("trx-lost")).toBeTruthy();
    expect(screen.getByTestId("trx-mine")).toBeTruthy();
    expect(screen.queryByTestId("trx-other")).toBeNull();
    expect(list.mock.calls.filter(([query]) => query.status === "NEEDS_REVIEW").every(([query]) => query.outletId === null)).toBe(true);
  });
});

describe("Detail Transaksi: sebab perlu ditinjau (K1)", () => {
  const openDetail = async (over: Partial<PaymentDetail>) => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ id: "lost" });
    jest.spyOn(payments, "detail").mockResolvedValue(payment("lost", over));
    await open(<TransactionDetail />);
    await screen.findByTestId("main-reference");
  };

  it.each([
    ["LATE", /dibayar setelah QR berakhir\..*hubungi bantuan/],
    ["AMOUNT_MISMATCH", /nominalnya berbeda dengan tagihan\..*hubungi bantuan/],
    ["DOUBLE_PAYMENT", /QR ini sudah pernah dibayar\..*hubungi bantuan/],
  ] as const)("%s menyebut sebabnya", async (reviewReason, text) => {
    await openDetail({ reviewReason });
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByText(/tidak cocok dengan tagihan/)).toBeNull();
  });

  it.each([null, undefined, "SEBAB_BARU"])("sebab %s memakai teks umum", async (reviewReason) => {
    await openDetail({ reviewReason: reviewReason as PaymentDetail["reviewReason"] });
    expect(screen.getByText(/tidak cocok dengan tagihan.*hubungi bantuan/)).toBeTruthy();
  });

  it("tautan ke pembayaran asal hanya ada bila relatedPaymentId dikirim", async () => {
    await openDetail({ relatedPaymentId: "asal" });
    await fireEvent.press(screen.getByTestId("btn-trx-related"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/transactions/[id]", params: { id: "asal" } });
  });

  it.each([null, undefined])("tanpa tautan bila relatedPaymentId %s", async (relatedPaymentId) => {
    await openDetail({ relatedPaymentId });
    expect(screen.queryByTestId("btn-trx-related")).toBeNull();
  });
});

describe("Detail Transaksi: catatan (S23)", () => {
  const openPaid = async (note?: string | null) => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ id: "paid" });
    jest.spyOn(payments, "detail").mockResolvedValue(payment("paid", { status: "SUCCESS", note }));
    await open(<TransactionDetail />);
    await screen.findByTestId("main-reference");
  };

  it("tampil setelah pembayaran lunas", async () => {
    await openPaid("Meja 4");
    expect(screen.getByText("Catatan")).toBeTruthy();
    expect(screen.getByTestId("trx-note").props.children).toBe("Meja 4");
  });

  it.each([null, undefined, "", "  "])("tidak tampil bila isinya %p", async (note) => {
    await openPaid(note);
    expect(screen.queryByText("Catatan")).toBeNull();
  });
});

describe("Detail Transaksi: kode untuk bantuan", () => {
  it("menonjolkan nomor referensi dan menjelaskan langkah berikutnya", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ id: "lost" });
    jest.spyOn(payments, "detail").mockResolvedValue(payment("lost", { referenceNo: "REF-1" }));
    await open(<TransactionDetail />);
    expect((await screen.findByTestId("main-reference")).props.children).toBe("REF-1");
    expect(screen.getByText("Sebutkan Nomor referensi ini bila menghubungi bantuan.")).toBeTruthy();
    expect(screen.getByText("Kode lainnya")).toBeTruthy();
    expect(screen.getByText(/tidak cocok dengan tagihan.*hubungi bantuan/)).toBeTruthy();
  });

  it("memakai ID transaksi bila nomor referensi belum ada", async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ id: "lost" });
    jest.spyOn(payments, "detail").mockResolvedValue(payment("lost"));
    await open(<TransactionDetail />);
    expect((await screen.findByTestId("main-reference")).props.children).toBe("lost");
    expect(screen.queryByText("Kode lainnya")).toBeNull();
  });
});
