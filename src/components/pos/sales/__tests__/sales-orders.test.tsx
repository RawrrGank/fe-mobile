import { router } from "expo-router";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { orders, type OrderSummary } from "@/services/orders";
import { SalesOrders } from "../sales-orders";

jest.mock("expo-router", () => {
  const { useEffect } = require("react");
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
    useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
  };
});
jest.mock("@/services/orders", () => ({ ...jest.requireActual("@/services/orders"), orders: { list: jest.fn(), detail: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const list = orders.list as jest.Mock;
const detail = orders.detail as jest.Mock;
const range = { dateFrom: "2026-12-17", dateTo: "2026-12-23" };
const now = new Date();
const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
const order = (over: Partial<OrderSummary>): OrderSummary => ({
  id: "o1", orderNumber: "INV-1", status: "PAID", method: "CASH", netTotal: 25000, cashierName: "Sari",
  createdAt: now.toISOString(), outlet: { id: "x", name: "Kota" }, ...over,
}) as OrderSummary;
const page = (data: OrderSummary[], total = data.length) => ({ data, meta: { page: 1, size: 20, total, totalPages: 1 } });

const setup = async (props: Partial<Parameters<typeof SalesOrders>[0]> = {}) => {
  const onReset = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <SalesOrders range={range} outletId={null} filter={{}} activeCount={0} onReset={onReset} {...props} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onReset };
};

describe("SalesOrders", () => {
  beforeEach(() => {
    list.mockReset();
    detail.mockReset();
    (router.push as jest.Mock).mockClear();
  });

  it("mengelompokkan order per hari dengan subtotal lunas, hanya menghitung PAID", async () => {
    list.mockResolvedValue(page([
      order({ id: "a", netTotal: 10000 }),
      order({ id: "b", netTotal: 5000, status: "REFUNDED" }),
      order({ id: "c", netTotal: 7000, createdAt: dayAgo.toISOString() }),
    ]));
    await setup();
    expect(await screen.findByText("Hari ini")).toBeTruthy();
    expect(screen.getByText("Kemarin")).toBeTruthy();
    expect(screen.getByLabelText(/^Lunas Rp\s?10\.000$/)).toBeTruthy();
    expect(screen.getByLabelText(/^Lunas Rp\s?7\.000$/)).toBeTruthy();
    expect(screen.getByText("3 order")).toBeTruthy();
    expect(screen.getByText(/WIB$/)).toBeTruthy();
  });

  it("baris menampilkan metode, kasir, outlet, dan status selain Lunas", async () => {
    list.mockResolvedValue(page([
      order({ id: "a" }),
      order({ id: "b", status: "PENDING", method: "QRIS", cashierName: undefined }),
      order({ id: "c", status: "CANCELLED" }),
    ]));
    await setup();
    expect(await screen.findAllByText(/Tunai · Sari · Kota/)).toHaveLength(2);
    expect(screen.getByText(/QRIS · Pemilik · Kota/)).toBeTruthy();
    expect(screen.getByText("Menunggu")).toBeTruthy();
    expect(screen.getByText("Dibatalkan")).toBeTruthy();
    expect(screen.queryByText("Lunas")).toBeNull();
  });

  it("outlet disembunyikan bila sudah memfilter satu outlet", async () => {
    list.mockResolvedValue(page([order({})]));
    await setup({ outletId: "x" });
    expect(await screen.findByText(/Tunai · Sari$/)).toBeTruthy();
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ outletId: "x", dateFrom: range.dateFrom, dateTo: range.dateTo }));
  });

  it("meneruskan filter status, metode, dan kasir ke service", async () => {
    list.mockResolvedValue(page([]));
    await setup({ filter: { status: "PAID", method: "QRIS", cashierId: "k1" }, activeCount: 3 });
    await screen.findByText("Tidak ada order untuk filter ini");
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ status: "PAID", method: "QRIS", cashierId: "k1" }));
  });

  it("mengetuk baris membuka detail order di ponsel", async () => {
    list.mockResolvedValue(page([order({ id: "abc" })]));
    await setup();
    await fireEvent.press(await screen.findByRole("button", { name: /Rp\s?25\.000, Lunas/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/kasir/order/[id]", params: { id: "abc" } });
  });

  it("kosong tanpa filter menyarankan rentang lain", async () => {
    list.mockResolvedValue(page([]));
    await setup();
    expect(await screen.findByText("Belum ada transaksi")).toBeTruthy();
    expect(screen.getByText("Coba rentang tanggal lain.")).toBeTruthy();
    expect(screen.queryByText("Reset filter")).toBeNull();
  });

  it("kosong dengan filter aktif menawarkan Reset filter", async () => {
    list.mockResolvedValue(page([]));
    const { onReset } = await setup({ activeCount: 1, filter: { status: "PAID" } });
    await fireEvent.press(await screen.findByText("Reset filter"));
    expect(onReset).toHaveBeenCalled();
  });

  it("error menampilkan pesan dan Coba Lagi, tanpa state kosong", async () => {
    list.mockRejectedValueOnce(new Error("Server mati"));
    await setup();
    expect(await screen.findByText("Server mati")).toBeTruthy();
    expect(screen.queryByText("Belum ada transaksi")).toBeNull();
    list.mockResolvedValue(page([order({})]));
    await fireEvent.press(screen.getByText("Coba Lagi"));
    expect(await screen.findByText("Hari ini")).toBeTruthy();
  });

  it("iPad: kolom kanan otomatis menampilkan order pertama dan berganti saat baris lain diketuk", async () => {
    list.mockResolvedValue(page([order({ id: "a", orderNumber: "INV-A" }), order({ id: "b", orderNumber: "INV-B", netTotal: 9000 })]));
    detail.mockImplementation(async (id: string) => ({
      id, orderNumber: id === "a" ? "INV-A" : "INV-B", status: "PAID", method: "CASH", netTotal: 1, items: [], createdAt: now.toISOString(), outlet: null,
    }));
    await setup({ wide: true });
    expect(await screen.findByText("INV-A")).toBeTruthy();
    expect(detail).toHaveBeenCalledWith("a");
    await fireEvent.press(screen.getByRole("button", { name: /Rp\s?9\.000, Lunas/ }));
    expect(await screen.findByText("INV-B")).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("iPad: tombol Buka detail membuka layar penuh", async () => {
    list.mockResolvedValue(page([order({ id: "a" })]));
    detail.mockResolvedValue({ id: "a", orderNumber: "INV-A", status: "PAID", method: "CASH", netTotal: 1, items: [], createdAt: now.toISOString(), outlet: null });
    await setup({ wide: true });
    await fireEvent.press(await screen.findByTestId("btn-order-panel-open"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/kasir/order/[id]", params: { id: "a" } });
  });

  it("iPad: tanpa order, panel menampilkan Pilih transaksi", async () => {
    list.mockResolvedValue(page([]));
    await setup({ wide: true });
    expect(await screen.findByText("Pilih transaksi")).toBeTruthy();
  });
});
