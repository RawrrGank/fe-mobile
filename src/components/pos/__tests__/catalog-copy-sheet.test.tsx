import { Alert } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ApiError } from "@/services/http";
import { pos } from "@/services/pos";
import type { Outlet } from "@/types";
import { CatalogCopySheet } from "../catalog-copy-sheet";

jest.mock("@/services/pos", () => ({ pos: { copyCatalog: jest.fn(), products: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const outlet = (id: string, name: string) => ({ id, name, status: "ACTIVE" }) as Outlet;
const target = outlet("t", "Cabang Tujuan");
const outlets = [target, outlet("s1", "Cabang Sumber 1"), outlet("s2", "Cabang Sumber 2")];
const copyCatalog = pos.copyCatalog as jest.Mock;
const products = pos.products as jest.Mock;
const counts: Record<string, number> = { t: 7, s1: 5, s2: 12 };
const source = (name: string, amount: number) => screen.findByText(`${name} · ${amount} produk aktif`);
const replace = async () => {
  await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
  await fireEvent.press(screen.getByTestId("btn-copy-confirm"));
};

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
    products.mockReset().mockImplementation(async ({ outletId }) => ({ data: [], meta: { total: counts[outletId] } }));
    jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it("menampilkan outlet tujuan, peringatan, dan hanya outlet sumber selain tujuan", async () => {
    await setup();
    expect(screen.getByText("Outlet tujuan Cabang Tujuan")).toBeTruthy();
    expect(screen.getByText("Katalog tujuan akan diganti")).toBeTruthy();
    expect(await source("Cabang Sumber 1", 5)).toBeTruthy();
    expect(await source("Cabang Sumber 2", 12)).toBeTruthy();
    expect(screen.queryByText(/^Cabang Tujuan/)).toBeNull();
  });

  it("tombol ganti katalog nonaktif sebelum sumber dipilih", async () => {
    await setup();
    await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
    expect(copyCatalog).not.toHaveBeenCalled();
  });

  it("menyalin dari sumber terpilih, memanggil onCopied, dan menampilkan ringkasan", async () => {
    copyCatalog.mockResolvedValue({ productsCopied: 12, categoriesCopied: 3 });
    const { onCopied } = await setup();
    await fireEvent.press(await source("Cabang Sumber 2", 12));
    await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
    // Konfirmasi akhir menyebut jumlah produk di kedua sisi.
    expect(copyCatalog).not.toHaveBeenCalled();
    expect(screen.getByText(/Ganti 7 produk aktif di Cabang Tujuan dengan 12 produk dari Cabang Sumber 2/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-copy-confirm"));
    expect(copyCatalog).toHaveBeenCalledWith("s2", "t");
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(Alert.alert).toHaveBeenCalledWith("Katalog disalin", "12 produk dan 3 kategori baru di Cabang Tujuan.");
  });

  it("outlet sumber tanpa produk tidak bisa dipilih (T2)", async () => {
    products.mockImplementation(async ({ outletId }) => ({ data: [], meta: { total: outletId === "s1" ? 0 : 3 } }));
    await setup();
    await fireEvent.press(await source("Cabang Sumber 1", 0));
    await fireEvent.press(screen.getByText("Ganti katalog tujuan"));
    expect(screen.queryByTestId("btn-copy-confirm")).toBeNull();
    expect(screen.getByText("Pilih outlet sumber dulu.")).toBeTruthy();
    expect(copyCatalog).not.toHaveBeenCalled();
  });

  it("jumlah produk gagal dimuat: sumber tetap terkunci sampai dihitung ulang", async () => {
    products.mockRejectedValue(new Error("offline"));
    await setup();
    expect(await screen.findByText("Cabang Sumber 1 · jumlah produk gagal dimuat")).toBeTruthy();
    products.mockImplementation(async ({ outletId }) => ({ data: [], meta: { total: counts[outletId] } }));
    await fireEvent.press(screen.getByText("Hitung ulang produk"));
    expect(await source("Cabang Sumber 1", 5)).toBeTruthy();
  });

  it("gagal menyalin menampilkan pesan error dan tidak memanggil onCopied", async () => {
    copyCatalog.mockRejectedValue(new ApiError(422, "Sumber tidak punya katalog"));
    const { onCopied } = await setup();
    await fireEvent.press(await source("Cabang Sumber 1", 5));
    await replace();
    expect(await screen.findByText("Sumber tidak punya katalog")).toBeTruthy();
    expect(onCopied).not.toHaveBeenCalled();
  });

  it("selama proses berjalan, sheet tidak bisa ditutup dan tombol tidak memanggil dua kali", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    copyCatalog.mockReturnValue(new Promise((r) => { resolve = r; }));
    const { onClose } = await setup();
    await fireEvent.press(await source("Cabang Sumber 1", 5));
    await replace();
    await fireEvent.press(screen.getByLabelText("Tutup"));
    expect(onClose).not.toHaveBeenCalled();
    expect(copyCatalog).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ productsCopied: 0, categoriesCopied: 0 }));
    await fireEvent.press(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
