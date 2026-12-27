import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import Login from "@/app/(auth)/login";
import { auth } from "@/services/auth";
import { ApiError } from "@/services/http";
import { useDevice } from "@/store/device-store";

let mockBlur: (() => void) | undefined;
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useFocusEffect: (effect: () => () => void) => {
    jest.requireActual("react").useEffect(() => { mockBlur = effect(); }, [effect]);
  },
}));

// Animasi header tidak diuji di sini; modul aslinya butuh bagian native.
jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  const animation = { duration: () => animation };
  return { __esModule: true, default: { View, createAnimatedComponent: (component: unknown) => component }, FadeIn: animation, FadeOut: animation, LinearTransition: animation };
});

const metrics = { frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = () => render(<SafeAreaProvider initialMetrics={metrics}><Login /></SafeAreaProvider>);

it("password dikosongkan saat layar ditinggalkan, email tetap (S5)", async () => {
  await open();
  await fireEvent.changeText(screen.getByLabelText("Email"), "a@contoh.test");
  await fireEvent.changeText(screen.getByLabelText("Password"), "PasswordLama1!");
  await act(async () => { mockBlur?.(); });
  expect(screen.getByLabelText("Password").props.value).toBe("");
  expect(screen.getByLabelText("Email").props.value).toBe("a@contoh.test");
});

it("kode outlet dari login terakhir diberi keterangan, dan pesan gagal menyarankan memeriksanya (S15)", async () => {
  useDevice.setState({ outletCode: "zk83-01" });
  jest.spyOn(auth, "cashierLogin").mockRejectedValue(new ApiError(401, "salah", "INVALID_CREDENTIALS"));
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  await open();
  await fireEvent.press(screen.getByTestId("tab-login-cashier"));
  expect(screen.getByText(/Terisi dari login terakhir/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Username kasir"), "zk83.andi");
  await fireEvent.changeText(screen.getByLabelText("Password"), "Rahasia1!");
  await fireEvent.press(screen.getByTestId("btn-submit-login"));
  expect(alert).toHaveBeenCalledWith("Gagal masuk", expect.stringContaining("Periksa kode outletnya lebih dulu"));
  await fireEvent.changeText(screen.getByLabelText("Kode outlet"), "k7q2-01");
  expect(screen.queryByText(/Terisi dari login terakhir/)).toBeNull();
});
