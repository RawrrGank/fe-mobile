import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import OutletFormRoute from "@/app/(main)/outlets/form";
import OrderDetail from "@/app/kasir/order/[id]";
import { account } from "@/services/account";
import { orders } from "@/services/orders";
import { outlets } from "@/services/outlets";
import { settlements } from "@/services/settlements";
import { finishVerification, useAppLock } from "@/store/app-lock-store";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("react-native-webview", () => ({ WebView: () => null }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (effect: () => void) => jest.requireActual("react").useEffect(effect, [effect]),
  useLocalSearchParams: () => ({ id: "o1", action: "CHANGE_ACCOUNT" }),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const show = (node: React.ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
const answer = async (ok: boolean) => {
  await waitFor(() => expect(useAppLock.getState().request).not.toBeNull());
  await act(async () => finishVerification(ok));
};

beforeEach(async () => {
  jest.restoreAllMocks();
  await useAuthStore.getState().login({ id: "u1", fullName: "A", email: "a@b.c", role: "OWNER" });
  await useAppLock.getState().setPin("u1", "258046", false);
});

it("refund baru dikirim setelah pemilik diverifikasi", async () => {
  const now = new Date().toISOString();
  const order = {
    id: "o1", orderNumber: "ORD-1", status: "PAID", createdAt: now, completedAt: now, method: "CASH",
    items: [], subtotal: 1000, netTotal: 1000, outlet: { id: "out", code: "A", name: "Kemang" }, outletAddress: "Jl. A",
  };
  jest.spyOn(account, "merchant").mockResolvedValue({ businessName: "Kopi", status: "ACTIVE" } as never);
  jest.spyOn(orders, "detail").mockResolvedValue(order as never);
  const refund = jest.spyOn(orders, "refund").mockResolvedValue({ ...order, status: "REFUNDED" } as never);
  await show(<OrderDetail />);
  await fireEvent.press(await screen.findByTestId("btn-order-refund"));
  await fireEvent.changeText(screen.getByPlaceholderText(/pesanan salah/), "Salah pesan");

  await fireEvent.press(screen.getByTestId("btn-refund-confirm"));
  await answer(false);
  expect(refund).not.toHaveBeenCalled();

  await waitFor(() => expect(screen.getByTestId("btn-refund-confirm")).toBeEnabled());
  await fireEvent.press(screen.getByTestId("btn-refund-confirm"));
  await answer(true);
  await waitFor(() => expect(refund).toHaveBeenCalledWith("o1", "Salah pesan"));
});

it("OTP ganti rekening baru diminta setelah pemilik diverifikasi", async () => {
  const accounts = [
    { id: "a1", holderName: "A", accountNumberMasked: "••1111" },
    { id: "a2", holderName: "A", accountNumberMasked: "••2222" },
  ];
  jest.spyOn(outlets, "detail").mockResolvedValue({ id: "o1", name: "Kemang", status: "ACTIVE", cashiers: [], settlementAccount: accounts[0] } as never);
  jest.spyOn(outlets, "eligibleAccounts").mockResolvedValue(accounts as never);
  jest.spyOn(settlements, "upcoming").mockRejectedValue(new Error("x"));
  const request = jest.spyOn(outlets, "request").mockRejectedValue(new Error("berhenti di sini"));
  await show(<OutletFormRoute />);
  await fireEvent.press(await screen.findByText(/••1111 · A/));
  await fireEvent.press(await screen.findByText(/••2222 · A/));

  await fireEvent.press(screen.getByTestId("btn-outlet-send-otp"));
  await answer(false);
  expect(request).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByTestId("btn-outlet-send-otp"));
  await answer(true);
  await waitFor(() => expect(request).toHaveBeenCalledWith({ type: "CHANGE_ACCOUNT", outletId: "o1", data: { settlementAccountId: "a2" } }));
});
