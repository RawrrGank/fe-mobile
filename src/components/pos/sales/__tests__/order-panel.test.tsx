import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { orders, type Order } from "@/services/orders";
import { OrderPanel } from "../order-panel";

jest.mock("@/services/orders", () => ({ ...jest.requireActual("@/services/orders"), orders: { detail: jest.fn() } }));

const detail = orders.detail as jest.Mock;
const order = (over: Partial<Order> = {}): Order => ({
  id: "ord1", orderNumber: "INV-001", outlet: { id: "o1", name: "Kota" }, cashierName: "Sari", status: "PAID", method: "CASH",
  grossTotal: 60000, netTotal: 50000, discount: 10000, cashReceived: 100000, change: 50000,
  items: [{ productId: "p1", name: "Kopi", quantity: 2, total: 40000, note: "Tanpa gula" }, { productId: "p2", name: "Roti", quantity: 1, total: 20000 }],
  createdAt: "2026-12-23T05:00:00Z", completedAt: "2026-12-23T05:05:00Z", ...over,
}) as Order;

const setup = async (orderId: string | null) => {
  const onOpen = jest.fn();
  await render(<OrderPanel orderId={orderId} onOpen={onOpen} />, { wrapper: createQueryWrapper().wrapper });
  return { onOpen };
};

describe("OrderPanel", () => {
  beforeEach(() => detail.mockReset());

  it("tanpa order terpilih menampilkan ajakan memilih transaksi", async () => {
    await setup(null);
    expect(screen.getByText("Pilih transaksi")).toBeTruthy();
    expect(detail).not.toHaveBeenCalled();
  });

  it("menampilkan indikator saat memuat", async () => {
    detail.mockReturnValue(new Promise(() => undefined));
    await setup("ord1");
    expect(screen.getByLabelText("Memuat detail order")).toBeTruthy();
  });

  it("order tunai lunas: status, total, item, catatan, diskon, uang diterima, kembalian", async () => {
    detail.mockResolvedValue(order());
    await setup("ord1");
    expect(await screen.findByTestId("order-panel")).toBeTruthy();
    expect(screen.getByText("Lunas · Tunai")).toBeTruthy();
    expect(screen.getByText("INV-001")).toBeTruthy();
    expect(screen.getByText("2× Kopi")).toBeTruthy();
    expect(screen.getByText("Catatan: Tanpa gula")).toBeTruthy();
    expect(screen.getByText("Diskon")).toBeTruthy();
    expect(screen.getByText("Uang diterima")).toBeTruthy();
    expect(screen.getByText("Kembalian")).toBeTruthy();
    expect(screen.getByText(/Sari · Kota/)).toBeTruthy();
  });

  it("order QRIS tidak menampilkan uang diterima dan pemilik jadi kasir bawaan", async () => {
    detail.mockResolvedValue(order({ method: "QRIS", cashierName: undefined, discount: 0, cashReceived: null }));
    await setup("ord1");
    expect(await screen.findByText("Lunas · QRIS")).toBeTruthy();
    expect(screen.queryByText("Uang diterima")).toBeNull();
    expect(screen.queryByText("Diskon")).toBeNull();
    expect(screen.getByText(/Pemilik · Kota/)).toBeTruthy();
  });

  it("order direfund menampilkan alasan dan tidak menampilkan kembalian", async () => {
    detail.mockResolvedValue(order({ status: "REFUNDED", refundedAt: "2026-12-23T06:00:00Z", refundReason: "Salah pesan" }));
    await setup("ord1");
    expect(await screen.findByText("Direfund · Tunai")).toBeTruthy();
    expect(screen.getByText(/Direfund · .*Salah pesan/)).toBeTruthy();
    expect(screen.queryByText("Kembalian")).toBeNull();
  });

  it("Buka detail meneruskan id order", async () => {
    detail.mockResolvedValue(order());
    const { onOpen } = await setup("ord1");
    await fireEvent.press(await screen.findByTestId("btn-order-panel-open"));
    expect(onOpen).toHaveBeenCalledWith("ord1");
  });

  it("error menampilkan pesan dan Coba lagi memuat ulang", async () => {
    detail.mockRejectedValueOnce(new Error("Timeout"));
    await setup("ord1");
    expect(await screen.findByText("Detail gagal dimuat: Timeout")).toBeTruthy();
    detail.mockResolvedValue(order());
    await fireEvent.press(screen.getByText("Coba lagi"));
    expect(await screen.findByTestId("order-panel")).toBeTruthy();
  });
});
