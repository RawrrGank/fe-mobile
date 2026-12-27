import { fireEvent, render, screen } from "@testing-library/react-native";
import type { OrderSummary } from "@/services/orders";
import { OrderRow } from "../order-row";

const order: OrderSummary = {
  id: "o1",
  orderNumber: "ORD-001",
  status: "PAID",
  method: "CASH",
  netTotal: 25000,
  cashierName: "Sari",
  createdAt: "2026-12-22T03:00:00Z",
  outlet: { id: "x", name: "Outlet Satu" } as OrderSummary["outlet"],
};

describe("OrderRow", () => {
  it("menampilkan nomor, nominal, status, lalu jam lebih dulu daripada metode dan outlet", async () => {
    await render(<OrderRow order={order} onPress={() => undefined} />);
    expect(screen.getByText("ORD-001")).toBeTruthy();
    expect(screen.getByText("Rp25.000")).toBeTruthy();
    expect(screen.getByText("Lunas")).toBeTruthy();
    expect(screen.getByText(/^22 Des 2026 · 10.00 WIB · Tunai · Outlet Satu$/)).toBeTruthy();
  });

  it("label aksesibilitas menggabungkan nomor, nominal, dan status", async () => {
    await render(<OrderRow order={order} onPress={() => undefined} />);
    expect(screen.getByRole("button", { name: "ORD-001, Rp25.000, Lunas" })).toBeTruthy();
  });

  it("onPress terpanggil", async () => {
    const onPress = jest.fn();
    await render(<OrderRow order={order} onPress={onPress} />);
    await fireEvent.press(screen.getByText("ORD-001"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("nama kasir hanya tampil dengan showCashier", async () => {
    const view = await render(<OrderRow order={order} onPress={() => undefined} />);
    expect(screen.queryByText(/Sari/)).toBeNull();
    await view.rerender(<OrderRow order={order} onPress={() => undefined} showCashier />);
    expect(screen.getByText(/Sari/)).toBeTruthy();
  });

  it("outlet kosong menampilkan strip", async () => {
    await render(<OrderRow order={{ ...order, outlet: null }} onPress={() => undefined} />);
    expect(screen.getByText(/ · —$/)).toBeTruthy();
  });

  it.each([
    ["PENDING", "Menunggu pembayaran"],
    ["EXPIRED", "Kedaluwarsa"],
    ["CANCELLED", "Dibatalkan"],
    ["REFUNDED", "Direfund"],
  ] as const)("status %s", async (status, label) => {
    await render(<OrderRow order={{ ...order, status, method: "QRIS" }} onPress={() => undefined} />);
    expect(screen.getByText(label)).toBeTruthy();
  });
});
