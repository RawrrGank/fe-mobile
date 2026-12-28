import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { pos, type StockMove } from "@/services/pos";
import { StockHistory } from "../stock-history";

jest.mock("@/services/pos", () => ({
  ...jest.requireActual("@/services/pos"),
  pos: { stockHistory: jest.fn() },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const stockHistory = pos.stockHistory as jest.Mock;
const USER_ID = "3f1c2b7a-9d4e-4c1b-8a55-0e6f7d8c9b10";
const move = (over: Partial<StockMove>): StockMove => ({
  id: "m1", type: "IN", quantity: 5, stockBefore: 10, stockAfter: 15, actor: USER_ID, actorName: "Budi",
  outlet: { id: "o1", name: "Outlet A", code: "OTL-1" }, createdAt: "2026-12-20T03:00:00Z", ...over,
});
const page = (data: StockMove[], totalPages = 1) => ({ data, meta: { page: 1, size: 20, total: data.length, totalPages } });

const setup = async (props: Partial<Parameters<typeof StockHistory>[0]> = {}) => {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <StockHistory productId="p1" version={0} {...props} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
};

describe("StockHistory", () => {
  beforeEach(() => stockHistory.mockReset());

  it("menampilkan state kosong saat belum ada pergerakan", async () => {
    stockHistory.mockResolvedValue(page([]));
    await setup();
    expect(await screen.findByText("Belum ada pergerakan stok.")).toBeTruthy();
  });

  it("stok masuk tampil dengan label, tanda +, dan rentang stok", async () => {
    stockHistory.mockResolvedValue(page([move({ note: "Kulakan" })]));
    await setup();
    expect(await screen.findByText("Stok masuk")).toBeTruthy();
    expect(screen.getByText("+5")).toBeTruthy();
    expect(screen.getByText("10 → 15")).toBeTruthy();
    expect(screen.getByText("“Kulakan”")).toBeTruthy();
    expect(screen.getByText(/Budi · Outlet A/)).toBeTruthy();
    expect(stockHistory).toHaveBeenCalledWith("p1", 1, undefined);
  });

  it("stok berkurang memakai tanda minus dan menampilkan nomor order", async () => {
    stockHistory.mockResolvedValue(page([move({ id: "m2", type: "SALE", quantity: -2, stockBefore: 15, stockAfter: 13, orderId: "abcdef1234567890" })]));
    await setup();
    expect(await screen.findByText("Terjual")).toBeTruthy();
    expect(screen.getByText("−2")).toBeTruthy();
    expect(screen.getByText(/Order abcdef12/)).toBeTruthy();
  });

  it.each([
    ["tanpa nama", { actorName: null }],
    ["dari server lama", { actorName: undefined }],
  ])("UUID pelaku %s tidak ditampilkan (S24)", async (_name, over) => {
    stockHistory.mockResolvedValue(page([move(over)]));
    await setup();
    expect(await screen.findByText(/Outlet A/)).toBeTruthy();
    expect(screen.queryByText(new RegExp(USER_ID))).toBeNull();
    expect(screen.queryByText(/Sistem/)).toBeNull();
  });

  it("perubahan oleh SYSTEM ditulis Sistem (S24)", async () => {
    stockHistory.mockResolvedValue(page([move({ actor: "SYSTEM", actorName: null })]));
    await setup();
    expect(await screen.findByText(/ · Sistem · Outlet A/)).toBeTruthy();
  });

  it("tombol Lihat order hanya ada bila onOpenOrder diberikan dan memakai id order penuh", async () => {
    stockHistory.mockResolvedValue(page([move({ type: "SALE", quantity: -5, stockAfter: 5, orderId: "order-123" })]));
    await setup();
    await screen.findByText("Terjual");
    expect(screen.queryByText("Lihat order")).toBeNull();
    const onOpenOrder = jest.fn();
    await setup({ onOpenOrder });
    await fireEvent.press((await screen.findAllByText("Lihat order"))[0]);
    expect(onOpenOrder).toHaveBeenCalledWith("order-123");
  });

  it("meneruskan outletId ke service", async () => {
    stockHistory.mockResolvedValue(page([]));
    await setup({ outletId: "o9" });
    await screen.findByText("Belum ada pergerakan stok.");
    expect(stockHistory).toHaveBeenCalledWith("p1", 1, "o9");
  });

  it("error memanggil onFailure dan Coba Lagi memuat ulang", async () => {
    const onFailure = jest.fn();
    stockHistory.mockRejectedValueOnce(new Error("Server error"));
    await setup({ onFailure });
    expect(await screen.findByText("Server error")).toBeTruthy();
    expect(onFailure).toHaveBeenCalled();
    expect(screen.queryByText("Belum ada pergerakan stok.")).toBeNull();
    stockHistory.mockResolvedValue(page([move({})]));
    await fireEvent.press(screen.getByText("Coba Lagi"));
    expect(await screen.findByText("Stok masuk")).toBeTruthy();
  });

  it("halaman berikutnya dimuat lewat Muat Lebih Banyak", async () => {
    stockHistory.mockResolvedValueOnce(page([move({ id: "a" })], 2));
    await setup();
    await screen.findByText("Stok masuk");
    stockHistory.mockResolvedValueOnce(page([move({ id: "b", type: "ADJUSTMENT", quantity: -1, stockBefore: 15, stockAfter: 14 })], 2));
    await fireEvent.press(screen.getByText("Muat Lebih Banyak"));
    expect(await screen.findByText("Koreksi")).toBeTruthy();
    expect(stockHistory).toHaveBeenLastCalledWith("p1", 2, undefined);
  });
});
