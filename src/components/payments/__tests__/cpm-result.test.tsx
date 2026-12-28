import { fireEvent, render, screen } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";

import { CpmResult } from "@/components/payments/cpm-result";
import type { PaymentDetail } from "@/services/payments";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

const item: PaymentDetail = {
  id: "c1", outlet: { id: "o1", name: "Warung Budi" } as PaymentDetail["outlet"], source: "TERIMA_PEMBAYARAN", method: "QRIS",
  qrMode: "CPM", amount: 80, status: "SUCCESS", createdAt: "2026-12-28T03:00:00Z", completedAt: "2026-12-28T03:05:00Z", referenceNo: "REF123",
};

it("menampilkan hasil lengkap dan menyalin nomor referensi", async () => {
  await render(<CpmResult item={item} />);
  expect(screen.getByText("Pembayaran berhasil")).toBeTruthy();
  expect(screen.getByText("Warung Budi")).toBeTruthy();
  expect(screen.getByText(/10:05 WIB/)).toBeTruthy();
  await fireEvent.press(screen.getByTestId("btn-cpm-copy-ref"));
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith("REF123");
  expect(await screen.findByLabelText("Nomor referensi disalin")).toBeTruthy();
});

it.each([
  ["PENDING", "Menunggu konfirmasi"],
  ["FAILED", "Pembayaran gagal"],
  ["NEEDS_REVIEW", "Dalam pemeriksaan"],
] as const)("status %s berjudul %s", async (status, title) => {
  await render(<CpmResult item={{ ...item, status }} />);
  expect(screen.getByText(title)).toBeTruthy();
});
