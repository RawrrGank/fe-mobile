import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Checkout from "@/app/kasir/checkout";
import KasirHistory from "@/app/kasir/history";
import { discountLimitOf } from "@/lib/discount";
import { orders } from "@/services/orders";
import { useCart } from "@/store/cart-store";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (effect: () => void) => jest.requireActual("react").useEffect(effect, [effect]),
  useIsFocused: () => true,
  useLocalSearchParams: () => ({}),
}));

const metrics = { frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = (view: ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{view}</SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });

beforeEach(() => {
  useAuthStore.setState({ user: { id: "c1", role: "CASHIER", outlet: { id: "o1", name: "Kemang", code: "K7Q2-01" } } as never });
  jest.spyOn(orders, "validate").mockResolvedValue({ valid: true, lines: [] } as never);
});

describe("Diskon persen (S6)", () => {
  const disabled = (id: string) => screen.getByTestId(id).props.accessibilityState?.disabled;

  it("di atas 100 ditolak dan mematikan semua tombol bayar; 100 tetap bisa tunai", async () => {
    useAuthStore.setState({ user: { id: "c1", role: "CASHIER", outlet: { id: "o1", name: "Kemang", code: "K7Q2-01" } } as never });
    useCart.getState().clear();
    useCart.getState().add({ productId: "p1", name: "Kopi", price: 20_000, max: 10 });
    await open(<Checkout />);
    await fireEvent.press(screen.getByText("Persen"));

    await fireEvent.changeText(screen.getByLabelText("Diskon (%)"), "150");
    expect(screen.getByText("Diskon maksimal 100%")).toBeTruthy();
    for (const id of ["btn-pay-qris", "btn-scan-qr-checkout", "btn-pay-cash"]) expect(disabled(id)).toBe(true);
    expect(useCart.getState().discount).toBeUndefined();

    await fireEvent.changeText(screen.getByLabelText("Diskon (%)"), "100");
    expect(screen.queryByText("Diskon maksimal 100%")).toBeNull();
    expect(disabled("btn-pay-cash")).toBeFalsy();
    expect(useCart.getState().discount).toEqual({ type: "PERCENT", value: 100 });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  });

  it("batas khusus kasir berlaku untuk persen dan rupiah; tanpa batas khusus 100%, pemilik tidak dibatasi", async () => {
    useAuthStore.setState({ user: { id: "c1", role: "CASHIER", maxDiscountPercent: 20, outlet: { id: "o1", name: "Kemang", code: "K7Q2-01" } } as never });
    useCart.getState().clear();
    useCart.getState().add({ productId: "p1", name: "Kopi", price: 20_000, max: 10 });
    await open(<Checkout />);
    await fireEvent.press(screen.getByText("Persen"));
    await fireEvent.changeText(screen.getByLabelText("Diskon (%)"), "21");
    expect(screen.getByText(/Batas diskon kamu 20%/)).toBeTruthy();
    for (const id of ["btn-pay-qris", "btn-scan-qr-checkout", "btn-pay-cash"]) expect(disabled(id)).toBe(true);
    await fireEvent.changeText(screen.getByLabelText("Diskon (%)"), "20");
    expect(screen.queryByText(/Batas diskon kamu/)).toBeNull();
    expect(disabled("btn-pay-cash")).toBeFalsy();

    await fireEvent.press(screen.getByText("Rupiah"));
    await fireEvent.changeText(screen.getByLabelText("Diskon (Rp)"), "4001");
    expect(disabled("btn-pay-cash")).toBe(true);
    await fireEvent.changeText(screen.getByLabelText("Diskon (Rp)"), "4000");
    expect(disabled("btn-pay-cash")).toBeFalsy();
    expect(discountLimitOf({ role: "OWNER", maxDiscountPercent: 5 })).toBe(100);
    expect(discountLimitOf({ role: "CASHIER" })).toBe(100);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  });
});

it("Riwayat kasir merinci tunai dan QRIS (S16)", async () => {
  const row = (id: string, method: string, netTotal: number) =>
    ({ id, orderNumber: id, status: "PAID", method, netTotal, createdAt: "2026-12-27T03:00:00Z", outlet: { id: "o1", name: "Kemang" } });
  jest.spyOn(orders, "list").mockImplementation(async ({ status }) => (status === "PENDING"
    ? { data: [], meta: { page: 1, perPage: 20, total: 2, totalPages: 1 } }
    : { data: [row("A", "CASH", 41_000), row("B", "QRIS", 12_500)], meta: { page: 1, perPage: 20, total: 2, totalPages: 1 } }) as never);
  await open(<KasirHistory />);
  expect(await screen.findByText("Tunai · 1 trx")).toBeTruthy();
  expect(screen.getByText(/^QRIS · \d+ trx$/)).toBeTruthy();
  expect(screen.getByLabelText("Menunggu bayar, 2 QR. Lihat daftar")).toBeTruthy();
});
