import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import OrderDetail from "@/app/kasir/order/[id]";
import { account } from "@/services/account";
import { orders } from "@/services/orders";
import { payments } from "@/services/payments";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
  // Seperti aslinya: berjalan saat layar terbuka, dibersihkan saat ditutup.
  useFocusEffect: (effect: () => void) => jest.requireActual("react").useEffect(effect, [effect]),
  useLocalSearchParams: () => ({ id: "o1" }),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const order = {
  id: "o1", orderNumber: "ORD-1", status: "CANCELLED", createdAt: "2026-12-23T03:00:00Z", paymentMethod: "CASH",
  items: [], subtotal: 1000, discountAmount: 0, total: 1000, outlet: { id: "out", code: "A", name: "Kemang" }, outletAddress: "Jl. A",
};

const open = async () => {
  await render(
    <SafeAreaProvider initialMetrics={metrics}><OrderDetail /></SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
};

beforeEach(async () => {
  jest.restoreAllMocks();
  jest.spyOn(account, "merchant").mockResolvedValue({ businessName: "Kopi", status: "ACTIVE" } as never);
  await useAuthStore.getState().login({ id: "u1", fullName: "A", email: "a@b.c", role: "OWNER" });
});

it("menampilkan error lalu memuat ulang saat Coba lagi ditekan", async () => {
  const detail = jest.spyOn(orders, "detail").mockRejectedValueOnce(new Error("Server mati")).mockResolvedValue(order as never);
  await open();
  await fireEvent.press(await screen.findByText("Coba lagi"));
  await waitFor(() => expect(screen.getAllByText("ORD-1").length).toBeGreaterThan(0));
  expect(detail).toHaveBeenCalledTimes(2);
});

it("order PENDING tanpa QR dibuka ulang sekali saja", async () => {
  const pending = { ...order, status: "PENDING", paymentMethod: "QRIS" };
  jest.spyOn(orders, "detail").mockResolvedValue(pending as never);
  const reopen = jest.spyOn(orders, "reopen").mockResolvedValue(
    { ...pending, payment: { paymentId: "p1", qrString: "QR", validityPeriod: "2030-01-01T00:00:00Z" } } as never);
  await open();
  await waitFor(() => expect(screen.getByTestId("btn-order-cancel")).toBeTruthy());
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(reopen).toHaveBeenCalledTimes(1);
});

it("QR menunggu: memberi tahu saat polling gagal dua kali, lalu hilang setelah berhasil", async () => {
  jest.useFakeTimers();
  try {
    const pending = { ...order, status: "PENDING", method: "QRIS", payment: { paymentId: "p1", qrString: "QR", validityPeriod: "2030-01-01T00:00:00Z" } };
    const detail = jest.spyOn(orders, "detail").mockResolvedValue(pending as never);
    await open();
    await waitFor(() => expect(screen.getByTestId("btn-order-cancel")).toBeTruthy());
    detail.mockRejectedValue(new Error("x"));
    await act(async () => { await jest.advanceTimersByTimeAsync(1600); });
    expect(screen.queryByText(/Koneksi terputus/)).toBeNull();
    await act(async () => { await jest.advanceTimersByTimeAsync(1600); });
    expect(screen.getByText("Koneksi terputus, status belum diperbarui.")).toBeTruthy();
    detail.mockResolvedValue(pending as never);
    await act(async () => { await jest.advanceTimersByTimeAsync(1600); });
    expect(screen.queryByText(/Koneksi terputus/)).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

it("order CPM menunggu: tanpa buka ulang, tanpa Batalkan, dan Cek status hanya memuat ulang", async () => {
  const pending = { ...order, status: "PENDING", method: "QRIS", payment: { paymentId: "p1", status: "PENDING", qrMode: "CPM", qrString: null, validityPeriod: null } };
  const detail = jest.spyOn(orders, "detail").mockResolvedValue(pending as never);
  const reopen = jest.spyOn(orders, "reopen");
  const inquiry = jest.spyOn(payments, "inquiry");
  await open();
  expect(await screen.findByText(/Jangan menagih ulang/)).toBeTruthy();
  expect(screen.queryByTestId("btn-order-cancel")).toBeNull();
  detail.mockResolvedValue({ ...pending, status: "CANCELLED", payment: { ...pending.payment, status: "FAILED" } } as never);
  await fireEvent.press(screen.getByText("Cek status"));
  expect(await screen.findByText("Pembayaran ditolak")).toBeTruthy();
  expect(reopen).not.toHaveBeenCalled();
  expect(inquiry).not.toHaveBeenCalled();
});
