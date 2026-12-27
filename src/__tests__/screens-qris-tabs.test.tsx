import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { router } from "expo-router";

import { Qris } from "@/components/payments/qris";
import { usePos } from "@/store/pos-store";
import { useAuthStore } from "@/store/session-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
}));
jest.mock("@/hooks/use-outlets", () => ({
  useOutlets: () => ({ value: [{ id: "o1", name: "Warung Budi", code: "a-01", status: "ACTIVE", isPrimary: true }], retry: jest.fn() }),
}));
jest.mock("@/components/payments/static-qr", () => {
  const { Text } = require("react-native");
  return { StaticQrPanel: () => <Text>panel statis</Text> };
});
jest.mock("@/components/payments/cpm-receive", () => {
  const { Text } = require("react-native");
  return { CpmReceive: () => <Text>panel pindai</Text> };
});
jest.mock("@/components/outlets", () => ({ OutletSelect: () => null }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.setState({ user: { fullName: "Budi", email: "b@x.id", role: "OWNER" } });
  usePos.setState({ active: true });
});

describe("QRIS: tab", () => {
  it("tab yang sudah dibuka tidak dipasang ulang", async () => {
    const { wrapper } = createQueryWrapper();
    await render(<SafeAreaProvider initialMetrics={metrics}><Qris /><Text /></SafeAreaProvider>, { wrapper });
    const header = screen.getByText("QRIS");
    await fireEvent.press(screen.getByText("Nominal"));
    await fireEvent.press(screen.getByText("1"));
    await fireEvent.press(screen.getByText("Statis"));
    await fireEvent.press(screen.getByText("Nominal"));
    expect(screen.getByTestId("qris-amount").props.children).toMatch(/1/);
    expect(screen.getByText("QRIS")).toBe(header);
  });

  it("mengganti isi di layar yang sama tanpa navigasi", async () => {
    const { wrapper } = createQueryWrapper();
    await render(<SafeAreaProvider initialMetrics={metrics}><Qris /><Text /></SafeAreaProvider>, { wrapper });
    expect(screen.getByText("panel statis")).toBeTruthy();

    await fireEvent.press(screen.getByText("Nominal"));
    expect(screen.getByText("Nominal tagihan")).toBeTruthy();

    await fireEvent.press(screen.getByText("Pindai QR"));
    expect(screen.getByText("panel pindai")).toBeTruthy();

    await fireEvent.press(screen.getByText("Statis"));
    expect(screen.getByText("panel statis")).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });
});
