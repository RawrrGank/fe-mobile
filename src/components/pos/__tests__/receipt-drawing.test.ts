import type { Order } from "@/services/orders";

import { buildReceiptDrawing, receiptFileName, receiptPixelWidth, wrapText } from "../receipt-drawing";

const order: Order = {
  id: "o1", orderNumber: "TRX-20261228-0001", outlet: { id: "a", name: "Kemang", code: "A" } as Order["outlet"], outletAddress: "Jl. Merdeka 1",
  cashierName: "Sari", status: "PAID", method: "CASH", grossTotal: 30_000, discount: 5_000, netTotal: 25_000, cashReceived: 50_000, change: 25_000,
  items: [{ productId: "p", name: "Paket Pagi", sellPrice: 30_000, quantity: 1, total: 30_000, note: "Tanpa gula",
    components: [{ productId: "c", name: "Kopi", sellPrice: 0, quantity: 2, total: 0 }] }],
  note: "Dibungkus", createdAt: "2026-12-28T03:00:00Z", completedAt: "2026-12-28T03:05:00Z",
};
const text = (value: Order, merchant?: string) => buildReceiptDrawing(value, merchant).lines.map((line) => line.text).join("\n");

it("memuat semua isi wajib POS-06", () => {
  const result = text(order, "Kopi Senja");
  for (const part of ["Kopi Senja", "Kemang", "Jl. Merdeka 1", "TRX-20261228-0001", "Kasir Sari", "Paket Pagi", "2 × Kopi", "Tanpa gula",
    "Rp30.000", "−Rp5.000", "Rp25.000", "Tunai", "Rp50.000", "Kembalian", "10.05", "Catatan: Dibungkus"]) expect(result).toContain(part);
});

it("struk refund bertanda DIREFUND beserta alasannya", () => {
  const result = text({ ...order, status: "REFUNDED", refundedAt: "2026-12-28T05:00:00Z", refundReason: "Salah pesan" });
  expect(result).toContain("DIREFUND");
  expect(result).toContain("Alasan refund: Salah pesan");
});

it("nama panjang dibungkus tanpa ada huruf yang hilang, dan kertas ikut memanjang", () => {
  const name = "Nasi Goreng Kampung Spesial Telur Dadar Dan Kerupuk Udang Ukuran Jumbo SupercalifragilisticexpialidociousSekali";
  const long = buildReceiptDrawing({ ...order, items: [{ ...order.items[0], name }] });
  expect(long.height).toBeGreaterThan(buildReceiptDrawing(order).height);
  expect(wrapText(name, 13.5, 200).join("").replace(/\s/g, "")).toBe(name.replace(/\s/g, ""));
  expect(Math.max(...long.lines.map((line) => line.y))).toBeLessThan(long.height);
});

it("struk sangat panjang dikecilkan agar gambar tetap muat di memori", () => {
  const items = Array.from({ length: 200 }, () => order.items[0]);
  const big = buildReceiptDrawing({ ...order, items });
  expect(receiptPixelWidth(buildReceiptDrawing(order))).toBe(1080);
  expect((receiptPixelWidth(big) * big.height) / big.width).toBeLessThanOrEqual(8100);
});

it("nama file bersih dari karakter yang tidak sah", () => {
  expect(receiptFileName({ orderNumber: "TRX/1 a" })).toBe("struk-TRX-1-a");
});
