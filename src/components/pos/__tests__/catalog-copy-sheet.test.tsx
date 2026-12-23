import { Alert } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ApiError } from "@/services/http";
import { pos } from "@/services/pos";
import type { Outlet } from "@/types";
import { CatalogCopySheet } from "../catalog-copy-sheet";

jest.mock("@/services/pos", () => ({ pos: { copyCatalog: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const outlet = (id: string, name: string) => ({ id, name, status: "ACTIVE" }) as Outlet;
const target = outlet("t", "Cabang Tujuan");
const outlets = [target, outlet("s1", "Cabang Sumber 1"), outlet("s2", "Cabang Sumber 2")];
const copyCatalog = pos.copyCatalog as jest.Mock;

const setup = async () => {
  const onCopied = jest.fn();
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CatalogCopySheet target={target} outlets={outlets} onCopied={onCopied} onClose={onClose} />
    </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onCopied, onClose };
};

describe("CatalogCopySheet", () => {
  beforeEach(() => {
    copyCatalog.mockReset();
    jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it("menampilkan outlet tujuan, peringatan, dan hanya outlet sumber selain tujuan", async () => {
    await setup();
    expect(screen.getByText("Outlet tujuan Cabang Tujuan")).toBeTruthy();
    expect(screen.getByText("Katalog tujuan akan diganti")).toBeTruthy();
    expect(screen.getByText("Cabang Sumber 1")).toBeTruthy();
    expect(screen.getByText("Cabang Sumber 2")).toBeTruthy();
    expect(screen.queryByText("Cabang Tujuan")).toBeNull();
  });

  it("tombol ganti katalog nonaktif sebelum sumber dipilih", async () => {
    await setup();
    await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
    expect(copyCatalog).not.toHaveBeenCalled();
  });

  it("menyalin dari sumber terpilih, memanggil onCopied, dan menampilkan ringkasan", async () => {
    copyCatalog.mockResolvedValue({ productsCopied: 12, categoriesCopied: 3 });
    const { onCopied } = await setup();
    await fireEvent.press(screen.getByText("Cabang Sumber 2"));
    await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
    expect(copyCatalog).toHaveBeenCalledWith("s2", "t");
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(Alert.alert).toHaveBeenCalledWith("Katalog disalin", "12 produk dan 3 kategori baru di Cabang Tujuan.");
  });

  it("gagal menyalin menampilkan pesan error dan tidak memanggil onCopied", async () => {
    copyCatalog.mockRejectedValue(new ApiError(422, "Sumber tidak punya katalog"));
    const { onCopied } = await setup();
    await fireEvent.press(screen.getByText("Cabang Sumber 1"));
    await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
    expect(await screen.findByText("Sumber tidak punya katalog")).toBeTruthy();
    expect(onCopied).not.toHaveBeenCalled();
  });

  it("selama proses berjalan, sheet tidak bisa ditutup dan tombol tidak memanggil dua kali", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    copyCatalog.mockReturnValue(new Promise((r) => { resolve = r; }));
    const { onClose } = await setup();
    await fireEvent.press(screen.getByText("Cabang Sumber 1"));
    await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
    await fireEvent.press(screen.getByLabelText("Tutup"));
    expect(onClose).not.toHaveBeenCalled();
    expect(copyCatalog).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ productsCopied: 0, categoriesCopied: 0 }));
    await fireEvent.press(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
