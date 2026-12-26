import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import EmailStep from "@/app/register/email";
import PasswordStep from "@/app/register/password";
import PhoneKtp from "@/app/register/phone-ktp";
import { auth } from "@/services/auth";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => false, replace: jest.fn() },
}));
jest.mock("@/hooks/use-step-nav", () => ({ useStepNav: () => ({ next: jest.fn(), fromReview: false }) }));
jest.mock("@/services/auth", () => ({ auth: { register: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const setup = (screenToRender: ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{screenToRender}</SafeAreaProvider>);
const next = () => fireEvent.press(screen.getByTestId("btn-next"));

describe("alasan tidak bisa lanjut", () => {
  it("email kosong", async () => {
    await setup(<EmailStep />);
    await next();
    expect(screen.getByText("Isi email dulu.")).toBeTruthy();
  });

  it("password kosong, lalu pesannya hilang setelah dipenuhi", async () => {
    await setup(<PasswordStep />);
    await next();
    expect(screen.getByText("Isi password dulu.")).toBeTruthy();
    expect(screen.getByText("Ulangi password di sini.")).toBeTruthy();
    expect(auth.register).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText("Password"), "rahasia123");
    expect(screen.queryByText("Isi password dulu.")).toBeNull();
  });

  it("foto KTP belum diambil", async () => {
    await setup(<PhoneKtp />);
    await next();
    expect(screen.getByText("Ambil foto KTP dulu.")).toBeTruthy();
  });
});
