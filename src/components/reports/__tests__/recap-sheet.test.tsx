import { fireEvent, render, screen } from "@testing-library/react-native";
import { shareAsync } from "expo-sharing";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { analytics } from "@/services/analytics";
import { RecapSheet } from "../recap-sheet";

jest.mock("expo-file-system", () => ({
  Paths: { cache: "cache" },
  File: jest.fn().mockImplementation((_dir: string, name: string) => ({ uri: `file:///cache/${name}`, create: jest.fn(), write: jest.fn() })),
}));
jest.mock("expo-sharing", () => ({ shareAsync: jest.fn(async () => undefined) }));
jest.mock("@/services/analytics", () => ({
  RECAP_MIME: { pdf: "application/pdf", csv: "text/csv" },
  analytics: { exportRecap: jest.fn() },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const exportRecap = analytics.exportRecap as jest.Mock;

const setup = async (props: { outletId?: string | null; outletName?: string; posActive?: boolean } = {}) => {
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <RecapSheet visible onClose={onClose} outletId={props.outletId ?? null} outletName={props.outletName ?? "Semua outlet"} posActive={props.posActive ?? true} />
    </SafeAreaProvider>,
  );
  return { onClose };
};

describe("RecapSheet", () => {
  beforeEach(() => {
    exportRecap.mockReset();
    (shareAsync as jest.Mock).mockClear();
  });

  it("menampilkan format PDF dan CSV serta nama outlet", async () => {
    await setup();
    expect(screen.getByText("PDF")).toBeTruthy();
    expect(screen.getByText("CSV")).toBeTruthy();
    expect(screen.getByText(/Semua outlet/)).toBeTruthy();
  });

  it("tombol unduh mengikuti format yang dipilih", async () => {
    await setup();
    expect(screen.getByText(/^Unduh PDF /)).toBeTruthy();
    await fireEvent.press(screen.getByText("CSV"));
    expect(screen.getByText(/^Unduh CSV /)).toBeTruthy();
  });

  it("mengunduh, membagikan berkas, lalu menutup sheet", async () => {
    exportRecap.mockResolvedValue(new Uint8Array([1, 2, 3]));
    const { onClose } = await setup({ outletId: "out-1", outletName: "Kopi Senja, Tebet" });
    await fireEvent.press(screen.getByTestId("btn-download-recap"));
    expect(exportRecap).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}$/), "pdf", "out-1", undefined);
    expect(shareAsync).toHaveBeenCalledWith(expect.stringMatching(/rekap_\d{4}-\d{2}_kopi-senja-tebet\.pdf$/), expect.objectContaining({ mimeType: "application/pdf" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("CSV mengirim isi berkas yang dipilih dan menamai berkas sesuai isinya", async () => {
    exportRecap.mockResolvedValue(new Uint8Array([1]));
    await setup();
    expect(screen.queryByText("Isi berkas")).toBeNull();
    await fireEvent.press(screen.getByText("CSV"));
    expect(screen.getByTestId("recap-dataset-uang-masuk")).toBeSelected();
    await fireEvent.press(screen.getByTestId("recap-dataset-produk"));
    await fireEvent.press(screen.getByTestId("btn-download-recap"));
    expect(exportRecap).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}$/), "csv", null, "produk");
    expect(shareAsync).toHaveBeenCalledWith(expect.stringMatching(/rekap-produk_\d{4}-\d{2}_semua-outlet\.csv$/), expect.objectContaining({ mimeType: "text/csv" }));
  });

  it("tanpa POS, CSV hanya menawarkan uang masuk QRIS", async () => {
    await setup({ posActive: false });
    await fireEvent.press(screen.getByText("CSV"));
    expect(screen.getByTestId("recap-dataset-uang-masuk")).toBeTruthy();
    expect(screen.queryByTestId("recap-dataset-order-kasir")).toBeNull();
  });

  it("bulan berjalan diberi keterangan data sampai hari ini", async () => {
    await setup();
    expect(screen.queryByText(/belum selesai/)).toBeNull();
    await fireEvent.press(screen.getAllByRole("button").find((item) => item.props.accessibilityState?.selected === false)!);
    expect(screen.getByText(/belum selesai\. Rekap berisi data sampai hari ini/)).toBeTruthy();
  });

  it("gagal unduh menampilkan pesan dan tidak menutup", async () => {
    exportRecap.mockRejectedValue(new Error("Server sibuk"));
    const { onClose } = await setup();
    await fireEvent.press(screen.getByTestId("btn-download-recap"));
    expect(await screen.findByText("Server sibuk")).toBeTruthy();
    expect(shareAsync).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
