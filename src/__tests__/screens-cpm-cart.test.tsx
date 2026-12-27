import { render, screen, waitFor } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

import CpmStatus from "@/app/qris-cpm/[id]";
import { payments } from "@/services/payments";
import { useCart } from "@/store/cart-store";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn(), canGoBack: () => true },
  useIsFocused: () => true,
  useLocalSearchParams: jest.fn(),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

beforeEach(async () => {
  jest.restoreAllMocks();
  await useAuthStore.getState().login({ id: "u1", fullName: "A", email: "a@b.c", role: "CASHIER" });
  useCart.getState().clear();
  useCart.getState().add({ productId: "p1", name: "Kopi", price: 10000 });
});

it.each([
  ["berhasil dari checkout", "1", "SUCCESS", 10000, 0],
  ["gagal", "1", "FAILED", 10000, 1],
  ["bukan dari checkout", undefined, "SUCCESS", 10000, 1],
  ["keranjang sudah berubah", "1", "SUCCESS", 5000, 1],
])("pembayaran %s", async (_, fromCart, status, amount, left) => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: "c1", ...(fromCart ? { fromCart } : {}) });
  jest.spyOn(payments, "detail").mockResolvedValue({ id: "c1", qrMode: "CPM", status, amount } as never);
  await render(<SafeAreaProvider initialMetrics={metrics}><CpmStatus /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
  await screen.findByText("Selesai");
  await waitFor(() => expect(useCart.getState().items).toHaveLength(left));
});
