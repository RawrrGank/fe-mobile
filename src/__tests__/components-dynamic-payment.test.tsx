import { act, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { DynamicPayment } from "@/components/payments/dynamic-payment";
import { queryClient } from "@/lib/query-client";
import { payments } from "@/services/payments";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({ router: { push: jest.fn() }, useIsFocused: () => true }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const qr = { paymentId: "p1", amount: 25000, outlet: null, status: "PENDING" as const, qrString: "000201" };
const open = () => render(
  <SafeAreaProvider initialMetrics={metrics}><DynamicPayment qr={qr} onBack={jest.fn()} onNew={jest.fn()} /></SafeAreaProvider>,
  { wrapper: createQueryWrapper().wrapper },
);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("polling berjalan selama PENDING, lalu berhenti setelah lunas", async () => {
  const detail = jest.spyOn(payments, "detail")
    .mockResolvedValueOnce({ id: "p1", status: "PENDING" } as never)
    .mockResolvedValue({ id: "p1", status: "SUCCESS", completedAt: "2026-12-23T05:00:00Z" } as never);
  await open();
  await act(async () => { await jest.advanceTimersByTimeAsync(1600); });
  await waitFor(() => expect(screen.queryByText("Cek Pembayaran")).toBeNull());
  const calls = detail.mock.calls.length;
  expect(calls).toBeGreaterThanOrEqual(2);
  await act(async () => { await jest.advanceTimersByTimeAsync(5000); });
  expect(detail).toHaveBeenCalledTimes(calls);
  expect(queryClient.getQueryData(["payment-status", "p1"])).toMatchObject({ status: "SUCCESS" });
});

it("memberi tahu saat polling gagal beruntun, lalu hilang setelah tersambung lagi", async () => {
  const detail = jest.spyOn(payments, "detail").mockRejectedValue(new Error("x"));
  await open();
  await act(async () => { await jest.advanceTimersByTimeAsync(1600); });
  expect(screen.queryByText(/Koneksi terputus/)).toBeNull();
  await act(async () => { await jest.advanceTimersByTimeAsync(3200); });
  expect(screen.getByText("Koneksi terputus, status belum diperbarui.")).toBeTruthy();
  detail.mockResolvedValue({ id: "p1", status: "PENDING" } as never);
  await act(async () => { await jest.advanceTimersByTimeAsync(1600); });
  expect(screen.queryByText(/Koneksi terputus/)).toBeNull();
});
