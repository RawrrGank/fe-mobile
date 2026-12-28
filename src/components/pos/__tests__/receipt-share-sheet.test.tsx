import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Share } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { exportHtmlPdf, exportPng } from "@/components/export/export-file";
import { account } from "@/services/account";
import { orders, type Order } from "@/services/orders";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

import { ReceiptShareSheet } from "../receipt-share-sheet";

jest.mock("@/components/export/export-file", () => ({ savesToFolder: true, exportPng: jest.fn(async () => true), exportHtmlPdf: jest.fn(async () => true) }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const order = { id: "o1", orderNumber: "TRX-1", status: "PAID", method: "CASH", items: [], grossTotal: 1000, netTotal: 1000, outlet: { id: "a", name: "Kemang" }, createdAt: "2026-12-28T03:00:00Z" } as unknown as Order;
const onClose = jest.fn();
const open = () => render(<SafeAreaProvider initialMetrics={metrics}><ReceiptShareSheet orderId="o1" outletAddress="Jl. Outlet" visible onClose={onClose} /></SafeAreaProvider>,
  { wrapper: createQueryWrapper().wrapper });

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(orders, "receipt").mockResolvedValue(order);
  jest.spyOn(account, "merchant").mockResolvedValue({ businessName: "Kopi Senja" } as never);
});
afterEach(() => jest.restoreAllMocks());

it("gambar dan PDF memuat nama merchant dan alamat outlet, lalu lembar ditutup", async () => {
  await open();
  await fireEvent.press(await screen.findByTestId("btn-receipt-png"));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  const [drawing, , options] = (exportPng as jest.Mock).mock.calls[0];
  expect(drawing.lines.map((line: { text: string }) => line.text)).toEqual(expect.arrayContaining(["Kopi Senja", "Jl. Outlet"]));
  expect(options).toMatchObject({ name: "struk-TRX-1", download: false });

  await fireEvent.press(screen.getByTestId("btn-receipt-save-pdf"));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
  const [html, , pdf] = (exportHtmlPdf as jest.Mock).mock.calls[0];
  expect(html).toContain("Jl. Outlet");
  expect(pdf).toMatchObject({ download: true });
});

it("batal memilih folder: lembar tetap terbuka tanpa galat", async () => {
  (exportPng as jest.Mock).mockResolvedValueOnce(false);
  await open();
  await fireEvent.press(await screen.findByTestId("btn-receipt-save-png"));
  await waitFor(() => expect(exportPng).toHaveBeenCalled());
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("gagal membuat file: pesannya tampil dan bisa dicoba lagi", async () => {
  (exportHtmlPdf as jest.Mock).mockRejectedValueOnce(new Error("PDF gagal dibuat."));
  await open();
  await fireEvent.press(await screen.findByTestId("btn-receipt-pdf"));
  expect(await screen.findByText("PDF gagal dibuat.")).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
});

it("nama merchant gagal dimuat (kasir): nama outlet dipakai", async () => {
  jest.spyOn(account, "merchant").mockRejectedValue(new Error("403"));
  const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" } as never);
  await open();
  await fireEvent.press(await screen.findByTestId("btn-receipt-text"));
  await waitFor(() => expect(share).toHaveBeenCalled());
  expect((share.mock.calls[0][0] as { message: string }).message).toContain("Kemang");
});

it("pesanan yang belum lunas tidak bisa dibagikan sebagai struk (S17)", async () => {
  jest.spyOn(orders, "receipt").mockResolvedValue({ ...order, status: "CANCELLED" });
  await open();
  expect(await screen.findByText(/belum lunas/)).toBeTruthy();
  expect(screen.queryByTestId("btn-receipt-png")).toBeNull();
});
