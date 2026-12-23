import { fireEvent, render, screen } from "@testing-library/react-native";
import { createQueryWrapper } from "@/test-utils/query-wrapper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ApiError } from "@/services/http";
import { pos, type Product } from "@/services/pos";
import { StockChangeSheet } from "../stock-change-sheet";

jest.mock("@/services/pos", () => ({ pos: { changeStock: jest.fn() } }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const product = { id: "p1", name: "Kopi", unit: "pcs", stockCurrent: 10, unlimitedStock: false } as Product;
const changeStock = pos.changeStock as jest.Mock;

const setup = async (type: "IN" | "ADJUSTMENT" | "OUT" | string, extra: { onSaved?: jest.Mock; onClose?: jest.Mock } = {}) => {
  const onSaved = extra.onSaved ?? jest.fn();
  const onClose = extra.onClose ?? jest.fn();
  await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <StockChangeSheet product={product} outletName="Outlet A" type={type as never} onClose={onClose} onSaved={onSaved} />
      </SafeAreaProvider>,
    { wrapper: createQueryWrapper().wrapper },
  );
  return { onSaved, onClose };
};

describe("StockChangeSheet", () => {
  beforeEach(() => changeStock.mockReset());

  it("stok masuk: judul, info stok tercatat, dan validasi jumlah kosong", async () => {
    await setup("IN");
    expect(screen.getByText("Stok masuk")).toBeTruthy();
    expect(screen.getByText("Outlet A · Stok tercatat: 10 pcs")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(screen.getByText("Isi jumlah stok masuk")).toBeTruthy();
    expect(changeStock).not.toHaveBeenCalled();
  });

  it("stok masuk: jumlah 0 ditolak", async () => {
    await setup("IN");
    await fireEvent.changeText(screen.getByLabelText("Jumlah masuk"), "0");
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(screen.getByText("Jumlah minimal 1")).toBeTruthy();
  });

  it("stok masuk: hanya digit diterima dan menyimpan dengan delta", async () => {
    changeStock.mockResolvedValue({ ...product, stockCurrent: 15 });
    const { onSaved } = await setup("IN");
    await fireEvent.changeText(screen.getByLabelText("Jumlah masuk"), "5ab");
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(changeStock).toHaveBeenCalledWith("p1", { type: "IN", quantity: 5, note: undefined });
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ stockCurrent: 15 }));
  });

  it("koreksi: terisi stok saat ini, catatan wajib", async () => {
    await setup("ADJUSTMENT");
    expect(screen.getByText("Koreksi stok")).toBeTruthy();
    expect(screen.getByLabelText("Stok fisik sekarang").props.value).toBe("10");
    await fireEvent.changeText(screen.getByLabelText("Stok fisik sekarang"), "8");
    expect(screen.getByText("Selisih -2")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(screen.getByText("Catatan koreksi wajib diisi")).toBeTruthy();
    expect(changeStock).not.toHaveBeenCalled();
  });

  it("koreksi: stok fisik sama dengan tercatat ditolak", async () => {
    await setup("ADJUSTMENT");
    await fireEvent.changeText(screen.getByLabelText("Catatan koreksi (wajib)"), "Opname");
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(screen.getByText("Stok fisik sama dengan stok tercatat")).toBeTruthy();
  });

  it("koreksi: menyimpan selisih dan catatan", async () => {
    changeStock.mockResolvedValue({ ...product, stockCurrent: 8 });
    const { onSaved } = await setup("ADJUSTMENT");
    await fireEvent.changeText(screen.getByLabelText("Stok fisik sekarang"), "8");
    await fireEvent.changeText(screen.getByLabelText("Catatan koreksi (wajib)"), " Rusak ");
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(changeStock).toHaveBeenCalledWith("p1", { type: "ADJUSTMENT", quantity: -2, note: "Rusak" });
    expect(onSaved).toHaveBeenCalled();
  });

  it("kegagalan server menampilkan pesan dan tidak memanggil onSaved", async () => {
    changeStock.mockRejectedValue(new Error("Jaringan putus"));
    const { onSaved } = await setup("IN");
    await fireEvent.changeText(screen.getByLabelText("Jumlah masuk"), "3");
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(await screen.findByText("Jaringan putus")).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("galat validasi server ditampilkan pada kolom terkait", async () => {
    changeStock.mockRejectedValue(new ApiError(422, "Gagal", "VALIDATION", [{ field: "quantity", code: "max", message: "Terlalu besar" }]));
    await setup("IN");
    await fireEvent.changeText(screen.getByLabelText("Jumlah masuk"), "999");
    await fireEvent.press(screen.getByTestId("btn-stock-save"));
    expect(await screen.findByText("Terlalu besar")).toBeTruthy();
  });
});
