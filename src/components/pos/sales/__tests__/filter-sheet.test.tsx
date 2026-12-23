import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { cashiers } from "@/services/cashiers";
import { orders } from "@/services/orders";
import { FilterSheet } from "../filter-sheet";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("@/services/cashiers", () => ({ cashiers: { list: jest.fn() } }));
jest.mock("@/services/orders", () => ({ ...jest.requireActual("@/services/orders"), orders: { list: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const range = { dateFrom: "2026-12-17", dateTo: "2026-12-23" };
const listCashiers = cashiers.list as jest.Mock;
const listOrders = orders.list as jest.Mock;

const setup = async (props: Partial<Parameters<typeof FilterSheet>[0]> = {}) => {
  const onApply = jest.fn();
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <FilterSheet visible value={{}} range={range} outletId={null} onApply={onApply} onClose={onClose} {...props} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onApply, onClose };
};

describe("FilterSheet", () => {
  beforeEach(() => {
    listCashiers.mockReset().mockResolvedValue([{ id: "k1", name: "Sari" }, { id: "k2", name: "Budi" }]);
    listOrders.mockReset().mockResolvedValue({ data: [], meta: { total: 12 } });
  });

  it("menampilkan opsi status, metode, dan kasir", async () => {
    await setup();
    expect(screen.getByText("Filter transaksi")).toBeTruthy();
    for (const label of ["Lunas", "Menunggu", "Direfund", "Dibatalkan", "Kedaluwarsa", "Tunai", "QRIS"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(await screen.findByText("Sari")).toBeTruthy();
    expect(screen.getByText("Budi")).toBeTruthy();
  });

  it("tanpa kasir, bagian Kasir tidak tampil", async () => {
    listCashiers.mockResolvedValue([]);
    await setup();
    await waitFor(() => expect(listCashiers).toHaveBeenCalled());
    expect(screen.queryByText("Kasir")).toBeNull();
  });

  it("gagal memuat kasir tidak merusak sheet", async () => {
    listCashiers.mockRejectedValue(new Error("x"));
    await setup();
    expect(screen.getByText("Filter transaksi")).toBeTruthy();
    expect(screen.queryByText("Kasir")).toBeNull();
  });

  it("jumlah order dihitung dari total API dan menyertakan rentang serta outlet", async () => {
    await setup({ outletId: "o1" });
    expect(await screen.findByText("Tampilkan 12 order")).toBeTruthy();
    expect(listOrders).toHaveBeenCalledWith({ page: 1, ...range, outletId: "o1", status: undefined, method: undefined, cashierId: undefined });
  });

  it("gagal menghitung order tetap menampilkan tombol Tampilkan order", async () => {
    listOrders.mockRejectedValue(new Error("x"));
    await setup();
    await waitFor(() => expect(listOrders).toHaveBeenCalled());
    expect(screen.getByText("Tampilkan order")).toBeTruthy();
  });

  it("memilih status, metode, dan kasir lalu menerapkan", async () => {
    const { onApply } = await setup();
    await fireEvent.press(screen.getByText("Lunas"));
    await fireEvent.press(screen.getByText("QRIS"));
    await fireEvent.press(await screen.findByText("Sari"));
    await fireEvent.press(screen.getByTestId("btn-filter-apply"));
    expect(onApply).toHaveBeenCalledWith({ status: "PAID", method: "QRIS", cashierId: "k1", cashierName: "Sari" });
  });

  it("memilih Semua pada status menghapus status", async () => {
    const { onApply } = await setup({ value: { status: "PAID" } });
    await fireEvent.press(screen.getAllByText("Semua")[0]);
    await fireEvent.press(screen.getByTestId("btn-filter-apply"));
    expect(onApply).toHaveBeenCalledWith({});
  });

  it("Reset mengosongkan pilihan tetapi baru berlaku saat Tampilkan", async () => {
    const { onApply } = await setup({ value: { status: "REFUNDED", method: "CASH" } });
    await fireEvent.press(screen.getByText("Reset"));
    expect(onApply).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("btn-filter-apply"));
    expect(onApply).toHaveBeenCalledWith({});
  });

  it("saat tidak terlihat tidak memanggil service", async () => {
    await setup({ visible: false });
    expect(listCashiers).not.toHaveBeenCalled();
    expect(listOrders).not.toHaveBeenCalled();
  });
});
