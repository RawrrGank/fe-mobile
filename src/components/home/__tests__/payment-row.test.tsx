import { render, screen } from "@testing-library/react-native";
import type { Payment } from "@/types";
import { PaymentRow } from "../payment-row";

const base: Payment = {
  id: "p1",
  outletId: "o1",
  outlet: { id: "o1", name: "Outlet Satu" } as Payment["outlet"],
  source: "STATIC_QR",
  status: "SUCCESS",
  amount: 15000,
  payer: { name: "Budi", issuer: "GoPay" },
  paidAt: "2026-12-22T03:00:00Z",
  createdAt: "2026-12-22T02:59:00Z",
};

describe("PaymentRow", () => {
  it("berhasil: judul issuer, nominal, status, dan nama pembayar", async () => {
    await render(<PaymentRow payment={base} />);
    expect(screen.getByText("GoPay")).toBeTruthy();
    expect(screen.getByText("Rp15.000")).toBeTruthy();
    expect(screen.getByText("Berhasil")).toBeTruthy();
    expect(screen.getByText(/Outlet Satu · QRIS Statis · Budi/)).toBeTruthy();
    expect(screen.getByLabelText("GoPay, Rp15.000, Berhasil")).toBeTruthy();
  });

  it.each([
    ["EXPIRED", "Kedaluwarsa"],
    ["CANCELLED", "Dibatalkan"],
  ] as const)("%s memakai label sumber sebagai judul dan tidak menampilkan pembayar", async (status, text) => {
    await render(<PaymentRow payment={{ ...base, status, source: "DYNAMIC_MANUAL" }} />);
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByText("Terima Pembayaran")).toBeTruthy();
    expect(screen.queryByText(/Budi/)).toBeNull();
  });

  it("fallbackTitle dipakai saat tidak ada pembayar", async () => {
    await render(<PaymentRow payment={{ ...base, payer: null, source: "POS" }} fallbackTitle="Pesanan #7" />);
    expect(screen.getByText("Pesanan #7")).toBeTruthy();
  });

  it("transaksi hari lain memuat tanggal, transaksi hari ini hanya jam (WIB)", async () => {
    jest.useFakeTimers({ now: new Date("2026-12-22T17:30:00Z"), doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] }); // 23 Des 00.30 WIB
    try {
      await render(<PaymentRow payment={base} />);
      expect(screen.getByText(/^22 Des · 10:00 · /)).toBeTruthy();
      await render(<PaymentRow payment={{ ...base, paidAt: "2026-12-22T17:10:00Z" }} />);
      expect(screen.getByText(/^00:10 · /)).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it("outlet kosong menampilkan strip", async () => {
    await render(<PaymentRow payment={{ ...base, outlet: null }} />);
    expect(screen.getByText(/ · — · /)).toBeTruthy();
  });
});
