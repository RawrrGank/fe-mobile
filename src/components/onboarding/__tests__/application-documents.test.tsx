import { Linking } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { onboarding, type ApiDocument } from "@/services/onboarding";
import { ApplicationDocuments } from "../application-documents";

const docs: ApiDocument[] = [
  { id: "d1", type: "KTP", reviewStatus: "VALID", fileName: "ktp.jpg" },
  { id: "d2", type: "NPWP", reviewStatus: "PENDING", fileName: "npwp.pdf" },
  { id: "d3", type: "NIB", reviewStatus: "PENDING" },
];

describe("ApplicationDocuments", () => {
  let open: jest.SpyInstance;
  beforeEach(() => {
    open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    open.mockClear();
    jest.spyOn(onboarding, "preview").mockResolvedValue({ url: "https://example.com/f", expiresAt: "x" });
  });
  afterEach(() => jest.restoreAllMocks());

  it("mode biasa menampilkan tombol per berkas yang punya nama file (mode mock)", async () => {
    await render(<ApplicationDocuments documents={docs} />);
    expect(screen.getByText("Lihat foto KTP")).toBeTruthy();
    expect(screen.getByText("Lihat NPWP")).toBeTruthy();
    expect(screen.queryByText("Lihat NIB")).toBeNull();
  });

  it("menekan tombol meminta tautan pratinjau lalu membukanya", async () => {
    await render(<ApplicationDocuments documents={docs} />);
    await fireEvent.press(screen.getByText("Lihat foto KTP"));
    await act(async () => {});
    expect(onboarding.preview).toHaveBeenCalledWith("", "d1");
    expect(open).toHaveBeenCalledWith("https://example.com/f");
  });

  it("gagal membuka menampilkan pesan error", async () => {
    (onboarding.preview as jest.Mock).mockRejectedValue(new Error("Tautan kedaluwarsa"));
    await render(<ApplicationDocuments documents={docs} />);
    await fireEvent.press(screen.getByText("Lihat NPWP"));
    await act(async () => {});
    expect(screen.getByText("Tautan kedaluwarsa")).toBeTruthy();
    expect(open).not.toHaveBeenCalled();
  });

  it("collapsible tanpa berkas tidak merender apa pun", async () => {
    await render(<ApplicationDocuments documents={[docs[2]]} collapsible />);
    expect(screen.queryByText(/berkas terunggah/)).toBeNull();
  });

  it("collapsible: lipat dulu, Lihat membuka daftar, Tutup melipat lagi", async () => {
    await render(<ApplicationDocuments documents={docs} collapsible />);
    expect(screen.getByText("2 berkas terunggah")).toBeTruthy();
    expect(screen.queryByLabelText("Buka foto KTP")).toBeNull();
    await fireEvent.press(screen.getByText("Lihat"));
    expect(screen.getByText("Foto KTP")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Buka foto KTP"));
    await act(async () => {});
    expect(open).toHaveBeenCalledWith("https://example.com/f");
    await fireEvent.press(screen.getByText("Tutup"));
    expect(screen.queryByLabelText("Buka foto KTP")).toBeNull();
  });
});
