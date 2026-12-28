import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Checkout from "@/app/kasir/checkout";
import { cpmAttempt, posCpmAttempt } from "@/services/cpm-attempt";
import { ApiError, NetworkError } from "@/services/http";
import { orders } from "@/services/orders";
import { payments } from "@/services/payments";
import { useCart } from "@/store/cart-store";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  Stack: { Screen: () => null },
  useFocusEffect: (effect: () => void) => jest.requireActual("react").useEffect(effect, [effect]),
  useIsFocused: () => true,
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const order = (status: string, quantity = 2) => ({ id: "ord1", status, items: [{ productId: "p1", quantity }] }) as never;
const notFound = new ApiError(404, "Transaksi tidak ditemukan.", "NOT_FOUND");
const items = () => useCart.getState().items.length;
const disabled = (id: string) => screen.getByTestId(id).props.accessibilityState?.disabled;

const open = () => render(<SafeAreaProvider initialMetrics={metrics}><Checkout /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
const scan = async () => {
  await waitFor(() => expect(disabled("btn-scan-qr-checkout")).toBeFalsy());
  await fireEvent.press(screen.getByTestId("btn-scan-qr-checkout"));
  await fireEvent.press(await screen.findByTestId("btn-scan-demo"));
  await fireEvent.press(await screen.findByText("Proses pembayaran"));
};

let checkout: jest.SpyInstance;
let detail: jest.SpyInstance;

beforeEach(async () => {
  jest.restoreAllMocks();
  jest.mocked(router.replace).mockClear();
  useAuthStore.setState({ user: { id: "c1", role: "CASHIER", outlet: { id: "o1", name: "Kemang", code: "K7Q2-01" } } as never });
  const left = await posCpmAttempt.read("c1");
  if (left) await posCpmAttempt.clear("c1", left);
  useCart.getState().clear();
  useCart.getState().add({ productId: "p1", name: "Kopi", price: 10_000 });
  useCart.getState().change("p1", 1);
  jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  jest.spyOn(orders, "validate").mockResolvedValue({ valid: true, lines: [] });
  jest.spyOn(payments, "limits").mockResolvedValue({ min: 1, max: 10_000_000, cpmMax: 5_000_000 });
  checkout = jest.spyOn(orders, "checkoutCpm");
  detail = jest.spyOn(payments, "detail");
});

it.each(["PAID", "PENDING"])("%s: order tercatat, keranjang kosong, lalu membuka order", async (status) => {
  checkout.mockResolvedValue(order(status));
  await open();
  await scan();
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: "/kasir/order/[id]", params: { id: "ord1" } }));
  expect(checkout).toHaveBeenCalledTimes(1);
  expect(checkout).toHaveBeenCalledWith(expect.objectContaining({
    items: [{ productId: "p1", quantity: 2, note: undefined }], qrContent: "DEMO-CPM-SUCCESS", requestId: expect.any(String),
  }));
  expect(items()).toBe(0);
  expect(await posCpmAttempt.read("c1")).toBeNull();
});

it("ditolak: keranjang utuh dan percobaan dibuang", async () => {
  checkout.mockResolvedValue(order("CANCELLED"));
  await open();
  await scan();
  expect(await screen.findByText("Pembayaran ditolak")).toBeTruthy();
  expect(items()).toBe(1);
  expect(router.replace).not.toHaveBeenCalled();
  expect(await posCpmAttempt.read("c1")).toBeNull();
});

it("jaringan putus: semua cara bayar terkunci sampai status pasti, lalu membuka order yang sama", async () => {
  checkout.mockRejectedValue(new NetworkError());
  detail.mockRejectedValue(new NetworkError());
  await open();
  await scan();
  expect(await screen.findByText("Pembayaran terakhir belum pasti")).toBeTruthy();
  for (const id of ["btn-pay-qris", "btn-scan-qr-checkout", "btn-pay-cash"]) expect(disabled(id)).toBe(true);
  expect(items()).toBe(1);

  detail.mockResolvedValue({ orderId: "ord1" });
  jest.spyOn(orders, "detail").mockResolvedValue(order("PAID"));
  await fireEvent.press(screen.getByTestId("btn-cpm-recheck"));
  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(detail).toHaveBeenLastCalledWith(checkout.mock.calls[0][0].requestId);
  expect(items()).toBe(0);
  expect(checkout).toHaveBeenCalledTimes(1);
});

it("belum tercatat di server: pindai ulang memakai requestId yang sama", async () => {
  checkout.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce(order("PAID"));
  detail.mockRejectedValue(notFound);
  await open();
  await scan();
  expect(await screen.findByText(/belum tercatat di server/)).toBeTruthy();
  await scan();
  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(checkout.mock.calls[1][0].requestId).toBe(checkout.mock.calls[0][0].requestId);
});

it("4xx pada percobaan pertama: tidak ada tagihan, percobaan dibuang", async () => {
  checkout.mockRejectedValue(new ApiError(422, "Stok habis.", "INSUFFICIENT_STOCK"));
  await open();
  await scan();
  await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith("Checkout ditolak", "Stok habis."));
  expect(detail).not.toHaveBeenCalled();
  expect(items()).toBe(1);
  expect(await posCpmAttempt.read("c1")).toBeNull();
});

it("aplikasi dibuka lagi: order lama dibuka tanpa menghapus keranjang pelanggan lain", async () => {
  await posCpmAttempt.save("c1", "lama");
  detail.mockResolvedValue({ orderId: "ord1" });
  jest.spyOn(orders, "detail").mockResolvedValue(order("PAID", 7));
  await open();
  await waitFor(() => expect(router.replace).toHaveBeenCalled());
  expect(items()).toBe(1);
  expect(checkout).not.toHaveBeenCalled();
});

it("server tanpa cpmMax: tombol pindai nonaktif dengan alasan", async () => {
  jest.mocked(payments.limits).mockResolvedValue({ min: 1, max: 10_000_000 });
  await open();
  expect(await screen.findByText("Pindai QR belum tersedia di server ini.")).toBeTruthy();
  expect(disabled("btn-scan-qr-checkout")).toBe(true);
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
});

it("percobaan keranjang dan nominal bebas tidak tertukar", async () => {
  await posCpmAttempt.save("c1", "pos");
  expect(await cpmAttempt.read("c1")).toBeNull();
  await cpmAttempt.save("c1", { id: "bebas", amount: 1, outletId: "o1" });
  expect(await posCpmAttempt.read("c1")).toBe("pos");
  await cpmAttempt.clear("c1", "bebas");
  expect(await posCpmAttempt.read("c1")).toBe("pos");
});
