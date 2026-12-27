import { act, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import OutletFormRoute from "@/app/(main)/outlets/form";
import { outlets } from "@/services/outlets";
import { payments } from "@/services/payments";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("react-native-webview", () => ({ WebView: () => null }));
let mockFocus: () => void = () => undefined;
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (effect: () => void) => {
    mockFocus = effect;
    jest.requireActual("react").useEffect(effect, [effect]);
  },
  useLocalSearchParams: () => ({ id: "o1", action: "DEACTIVATE" }),
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

it("nonaktifkan outlet: QR menunggu diperiksa ulang saat kembali ke form", async () => {
  jest.spyOn(outlets, "detail").mockResolvedValue({ id: "o1", name: "Kemang", status: "ACTIVE", cashiers: [] } as never);
  jest.spyOn(outlets, "list").mockResolvedValue([{ id: "o1", status: "ACTIVE" }, { id: "o2", status: "ACTIVE" }] as never);
  const list = jest.spyOn(payments, "list").mockResolvedValueOnce({ data: [{ id: "p1" }], meta: { totalPages: 1 } } as never)
    .mockResolvedValue({ data: [], meta: { totalPages: 0 } });
  await render(<SafeAreaProvider initialMetrics={metrics}><OutletFormRoute /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });
  expect(await screen.findByText(/Masih ada 1 QR menunggu/)).toBeTruthy();
  await act(async () => { mockFocus(); });
  expect(await screen.findByText("QRIS statis tetap menerima pembayaran.")).toBeTruthy();
  expect(list).toHaveBeenCalledTimes(2);
  expect(screen.queryByText(/Masih ada 1 QR menunggu/)).toBeNull();
});
