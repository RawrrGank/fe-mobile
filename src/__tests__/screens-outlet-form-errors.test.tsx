import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import OutletFormRoute from "@/app/(main)/outlets/form";
import { ApiError } from "@/services/http";
import { onboarding } from "@/services/onboarding";
import { outlets } from "@/services/outlets";
import { useFormDraft } from "@/store/form-draft-store";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

jest.mock("react-native-webview", () => ({ WebView: () => null }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({}),
}));

const metrics = { frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = () => render(<SafeAreaProvider initialMetrics={metrics}><OutletFormRoute /></SafeAreaProvider>, { wrapper: createQueryWrapper().wrapper });

beforeEach(() => {
  useFormDraft.getState().reset();
  jest.spyOn(onboarding, "cities").mockResolvedValue([{ code: "3171", name: "Jakarta Pusat" }] as never);
  jest.spyOn(outlets, "eligibleAccounts").mockResolvedValue([{ id: "a1", holderName: "Rina", accountNumberMasked: "•••• 1234" }] as never);
});

it("form kosong menandai semua kolom wajib sekaligus (S20)", async () => {
  const request = jest.spyOn(outlets, "request").mockClear();
  await open();
  await fireEvent.press(await screen.findByTestId("btn-outlet-send-otp"));
  const messages = ["Nama outlet minimal 3 karakter.", "Isi dengan huruf, angka, spasi, titik, koma, atau tanda hubung.",
    "Pilih titik di peta atau isi koordinatnya.", "Isi alamat outlet.", "Pilih kota/kabupaten.", "Pilih rekening pencairan."];
  for (const message of messages) expect(screen.getByText(message)).toBeTruthy();
  expect(request).not.toHaveBeenCalled();
  // Mengisi satu kolom hanya menghapus galat kolom itu.
  await fireEvent.changeText(screen.getByLabelText("Nama outlet"), "Kemang");
  expect(screen.queryByText(messages[0])).toBeNull();
  expect(screen.getByText(messages[3])).toBeTruthy();
});

it("galat server ditaruh di kolomnya", async () => {
  useFormDraft.getState().setOutlet({ name: "Kemang", qrisName: "Kemang", address: "Jl. Kemang", city: "3171", coordinates: "-6.2, 106.8", accountId: "a1" });
  jest.spyOn(outlets, "request").mockRejectedValue(new ApiError(422, "Data tidak valid", "VALIDATION_ERROR",
    [{ field: "data.displayNameQris", code: "INVALID", message: "Nama QRIS ditolak" }, { field: "address", code: "INVALID", message: "Alamat ditolak" }]));
  await open();
  await fireEvent.press(await screen.findByTestId("btn-outlet-send-otp"));
  expect(await screen.findByText("Nama QRIS ditolak")).toBeTruthy();
  expect(screen.getByText("Alamat ditolak")).toBeTruthy();
});
