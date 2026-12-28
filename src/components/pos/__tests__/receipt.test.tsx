import { render, screen } from "@testing-library/react-native";
import type { Order } from "@/services/orders";
import { Receipt, receiptHtml, receiptText } from "../receipt";

const base: Order = {
  id: "o1",
  orderNumber: "ORD-001",
  outlet: { id: "out1", name: "Outlet Satu" } as Order["outlet"],
  outletAddress: "Jl. Merdeka 1",
  cashierName: "Sari",
  status: "PAID",
  method: "CASH",
  grossTotal: 30000,
  discount: 5000,
  netTotal: 25000,
  cashReceived: 50000,
  change: 25000,
  items: [
    { productId: "p1", name: "Kopi", sellPrice: 10000, quantity: 2, total: 20000, note: "Tanpa gula" },
    { productId: "p2", name: "Teh <Manis>", sellPrice: 10000, quantity: 1, total: 10000 },
  ],
  note: "Dibungkus",
  createdAt: "2026-12-22T03:00:00Z",
  completedAt: "2026-12-22T03:05:00Z",
};

describe("receiptText", () => {
  it("memuat item, catatan, subtotal, diskon, total, tunai, dan kembalian", () => {
    const text = receiptText(base, "Warung Budi");
    expect(text).toContain("Warung Budi");
    expect(text).toContain("ORD-001");
    expect(text).toContain("Kasir: Sari");
    expect(text).toContain("2 x Rp10.000 = Rp20.000");
    expect(text).toContain("Catatan: Tanpa gula");
    expect(text).toContain("Subtotal: Rp30.000");
    expect(text).toContain("Diskon: -Rp5.000");
    expect(text).toContain("Total: Rp25.000");
    expect(text).toContain("Metode: Tunai");
    expect(text).toContain("Tunai: Rp50.000");
    expect(text).toContain("Kembalian: Rp25.000");
    expect(text).toContain("Catatan: Dibungkus");
    expect(text.endsWith("Terima kasih!")).toBe(true);
  });

  it("nama merchant default dan tanpa diskon", () => {
    const text = receiptText({ ...base, discount: 0 });
    expect(text.startsWith("wondr merchant")).toBe(true);
    expect(text).not.toContain("Diskon");
  });

  it("QRIS tidak memuat tunai dan kembalian", () => {
    const text = receiptText({ ...base, method: "QRIS" });
    expect(text).toContain("Metode: QRIS");
    expect(text).not.toContain("Kembalian");
    expect(text).not.toContain("Tunai:");
  });

  it("order refund menandai DIREFUND dengan alasan", () => {
    const text = receiptText({ ...base, status: "REFUNDED", refundReason: "Salah pesan" });
    expect(text).toContain("DIREFUND: Salah pesan");
  });

  it("kembalian 0 tetap dicetak", () => {
    expect(receiptText({ ...base, cashReceived: 25000, change: 0 })).toContain("Kembalian: Rp0");
  });
});

describe("pesanan yang belum dibayar (S17)", () => {
  it.each([
    ["PENDING", "BELUM DIBAYAR"],
    ["CANCELLED", "DIBATALKAN"],
    ["EXPIRED", "KEDALUWARSA"],
  ] as const)("%s ditandai dan tanpa ucapan terima kasih", async (status, mark) => {
    const order: Order = { ...base, status, method: "QRIS" };
    expect(receiptText(order)).toContain(mark);
    expect(receiptText(order)).not.toContain("Terima kasih");
    expect(receiptHtml(order)).toContain(mark);
    expect(receiptHtml(order)).not.toContain("Terima kasih");
    await render(<Receipt order={order} />);
    expect(screen.getByText(mark)).toBeTruthy();
    expect(screen.getByLabelText("Ringkasan pesanan")).toBeTruthy();
    expect(screen.queryByText("Terima kasih sudah berbelanja")).toBeNull();
  });

  it("lunas tanpa tanda; refund tetap struk tetapi bertanda", () => {
    expect(receiptText(base)).not.toContain("***");
    expect(receiptHtml({ ...base, status: "REFUNDED" })).toContain("DIREFUND");
    expect(receiptHtml({ ...base, status: "REFUNDED" })).toContain("Terima kasih");
    const refunded = receiptHtml({ ...base, status: "REFUNDED", refundedAt: "2026-12-23T03:00:00Z", refundReason: "Salah <pesan>" });
    expect(refunded).toContain("23 Des 2026");
    expect(refunded).toContain("Salah &lt;pesan&gt;");
    expect(receiptHtml(base)).not.toContain("Direfund");
  });
});

describe("receiptHtml", () => {
  it("meng-escape karakter HTML dari nama produk", () => {
    const html = receiptHtml(base, "Warung Budi");
    expect(html).toContain("Teh &lt;Manis&gt;");
    expect(html).not.toContain("<Manis>");
  });

  it("memuat nomor order, total, dan kembalian", () => {
    const html = receiptHtml(base, "Warung Budi");
    expect(html).toContain("ORD-001");
    expect(html).toContain("Rp25.000");
    expect(html).toContain("Kembalian");
    expect(html).toContain("Outlet Satu");
  });

  it("tanpa merchantName memakai nama outlet sebagai judul", () => {
    expect(receiptHtml(base)).toContain("Outlet Satu");
  });
});

describe("Receipt", () => {
  it("menampilkan struk dengan item, total, dan kembalian", async () => {
    await render(<Receipt order={base} merchantName="Warung Budi" />);
    expect(screen.getByLabelText("Struk")).toBeTruthy();
    expect(screen.getByText("Warung Budi")).toBeTruthy();
    expect(screen.getByText("Outlet Satu")).toBeTruthy();
    expect(screen.getByText("Kopi")).toBeTruthy();
    expect(screen.getByText("Subtotal")).toBeTruthy();
    expect(screen.getByText("Diskon")).toBeTruthy();
    expect(screen.getByText("Kembalian")).toBeTruthy();
    expect(screen.getByText("Catatan: Tanpa gula")).toBeTruthy();
  });

  it("tanpa diskon tidak menampilkan subtotal; QRIS tanpa tunai", async () => {
    await render(<Receipt order={{ ...base, discount: 0, method: "QRIS" }} />);
    expect(screen.queryByText("Subtotal")).toBeNull();
    expect(screen.queryByText("Kembalian")).toBeNull();
    expect(screen.getByText("QRIS")).toBeTruthy();
  });
});
