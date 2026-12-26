import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import AccountStep from "@/app/register/account";
import { onboarding } from "@/services/onboarding";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => false, replace: jest.fn() },
  useFocusEffect: jest.fn(),
}));
jest.mock("@/hooks/use-step-nav", () => ({ useStepNav: () => ({ next: jest.fn(), fromReview: false }) }));
jest.mock("@/services/onboarding", () => ({ onboarding: { checkBankAccount: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const setup = () => render(<SafeAreaProvider initialMetrics={metrics}><AccountStep /></SafeAreaProvider>);

describe("Isi data rekening", () => {
  it("menekan Lanjut dengan field kosong menjelaskan apa yang kurang", async () => {
    await setup();
    await fireEvent.press(screen.getByTestId("btn-next"));
    expect(screen.getByText("Isi nomor rekening dulu.")).toBeTruthy();
    expect(screen.getByText("Isi nomor HP dulu.")).toBeTruthy();
    expect(onboarding.checkBankAccount).not.toHaveBeenCalled();
  });

  it("nomor yang belum lengkap diberi tahu saat pindah field, lalu hilang saat diperbaiki", async () => {
    await setup();
    const phone = screen.getByLabelText("Nomor HP");
    await fireEvent.changeText(phone, "812");
    await fireEvent(phone, "blur");
    expect(screen.getByText("Nomor HP belum lengkap, minimal 9 digit.")).toBeTruthy();
    await fireEvent.changeText(phone, "8123");
    expect(screen.queryByText("Nomor HP belum lengkap, minimal 9 digit.")).toBeNull();
  });
});
