import { setStringAsync } from "expo-clipboard";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useInAppBanner } from "@/store/in-app-banner-store";
import { MenuSection, ProfileHead, SuspendedRow, CopyRow, Band } from "../profile-parts";

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn() }));
const copy = setStringAsync as jest.Mock;

describe("ProfileHead", () => {
  it("menampilkan inisial dua kata pertama, peran, dan sub", async () => {
    await render(<ProfileHead name="budi santoso wijaya" role="Pemilik" sub="budi@mail.com" />);
    expect(screen.getByText("BS")).toBeTruthy();
    expect(screen.getByText("Pemilik")).toBeTruthy();
    expect(screen.getByText("budi@mail.com")).toBeTruthy();
  });

  it("nama satu kata dan tanpa sub", async () => {
    await render(<ProfileHead name="Sari" role="Kasir" />);
    expect(screen.getByText("S")).toBeTruthy();
    expect(screen.queryByText("budi@mail.com")).toBeNull();
  });
});

describe("MenuSection", () => {
  it("menampilkan judul dan anak", async () => {
    await render(<MenuSection title="Akun"><Band /><SuspendedRow /></MenuSection>);
    expect(screen.getByText("Akun")).toBeTruthy();
    expect(screen.getByText(/Merchant ditangguhkan/)).toBeTruthy();
  });

  it("tanpa judul tidak merender teks judul", async () => {
    await render(<MenuSection band={false}><SuspendedRow /></MenuSection>);
    expect(screen.queryByText("Akun")).toBeNull();
  });
});

describe("SuspendedRow", () => {
  it("memberi peringatan merchant ditangguhkan", async () => {
    await render(<SuspendedRow />);
    expect(screen.getByText(/Merchant ditangguhkan/)).toBeTruthy();
    expect(screen.getByText(/Hubungi Merchant Care/)).toBeTruthy();
  });
});

describe("CopyRow", () => {
  beforeEach(() => { copy.mockReset(); useInAppBanner.setState({ current: undefined }); });

  it("menyalin nilai dan menampilkan banner sukses", async () => {
    copy.mockResolvedValue(true);
    await render(<CopyRow label="Kode merchant" value="MRC-001" testID="copy" />);
    expect(screen.getByText("MRC-001")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("copy"));
    await act(async () => {});
    expect(copy).toHaveBeenCalledWith("MRC-001");
    expect(useInAppBanner.getState().current).toMatchObject({ title: "Kode merchant disalin", message: "MRC-001" });
  });

  it("gagal menyalin menampilkan banner peringatan", async () => {
    copy.mockRejectedValue(new Error("x"));
    await render(<CopyRow label="MID" value="123" testID="copy" />);
    await fireEvent.press(screen.getByTestId("copy"));
    await act(async () => {});
    expect(useInAppBanner.getState().current).toMatchObject({ title: "MID gagal disalin", tone: "warning" });
  });
});
