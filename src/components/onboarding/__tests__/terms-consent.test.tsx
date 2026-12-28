import { fireEvent, render, screen } from "@testing-library/react-native";
import { openBrowserAsync } from "expo-web-browser";

import { onboarding } from "@/services/onboarding";
import { createQueryWrapper } from "@/test-utils/query-wrapper";

import { TermsConsent } from "../terms-consent";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(async () => ({ type: "opened" })) }));

const onChange = jest.fn();
const open = (scale?: "MIKRO") => render(<TermsConsent scale={scale} checked={false} onChange={onChange} />, { wrapper: createQueryWrapper().wrapper });

beforeEach(() => jest.clearAllMocks());
afterEach(() => { jest.restoreAllMocks(); delete process.env.EXPO_PUBLIC_TERMS_URL; });

it("menampilkan tarif skala usaha sebelum bisa dicentang", async () => {
  await open("MIKRO");
  expect(await screen.findByText("0,3%")).toBeTruthy();
  expect(screen.queryByText("Usaha kecil")).toBeNull();
  await fireEvent.press(screen.getByRole("checkbox"));
  expect(onChange).toHaveBeenCalledWith(true);
});

it("tanpa skala: semua tarif ditampilkan", async () => {
  await open();
  expect(await screen.findByText("Usaha menengah")).toBeTruthy();
  expect(screen.getByText("Usaha mikro")).toBeTruthy();
});

it("tarif gagal dimuat: tidak ada angka, centang terkunci, dan bisa dicoba lagi", async () => {
  jest.spyOn(onboarding, "mdrTariffs").mockRejectedValueOnce(new Error("Server mati"));
  await open("MIKRO");
  expect(await screen.findByText("Tarif MDR gagal dimuat")).toBeTruthy();
  expect(screen.queryByText(/%/)).toBeNull();
  await fireEvent.press(screen.getByRole("checkbox"));
  expect(onChange).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Coba lagi"));
  expect(await screen.findByText("0,3%")).toBeTruthy();
});

it("tautan S&K hanya tampil bila naskah resmi sudah diatur", async () => {
  process.env.EXPO_PUBLIC_TERMS_URL = "";
  await open("MIKRO");
  await screen.findByText("0,3%");
  expect(screen.queryByTestId("link-terms")).toBeNull();
  await screen.unmount();

  process.env.EXPO_PUBLIC_TERMS_URL = "https://bni.test/sk";
  await open("MIKRO");
  await fireEvent.press(await screen.findByTestId("link-terms"));
  expect(openBrowserAsync).toHaveBeenCalledWith("https://bni.test/sk");
});
