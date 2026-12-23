import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MAX_PRODUCT_OUTLETS } from "@/constants/pos";
import type { Outlet } from "@/types";
import { ProductOutletSheet } from "../product-outlet-sheet";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const outlet = (id: string, name: string, status = "ACTIVE") => ({ id, name, status }) as Outlet;
const main = outlet("main", "Pusat");

const setup = async (outlets: Outlet[], selectedIds: string[]) => {
  const onChange = jest.fn();
  const onClose = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ProductOutletSheet catalogueOutlet={main} outlets={outlets} selectedIds={selectedIds} onChange={onChange} onClose={onClose} />
    </SafeAreaProvider>,
  );
  return { onChange, onClose };
};

describe("ProductOutletSheet", () => {
  it("menampilkan penjelasan dengan nama outlet katalog dan batas outlet", async () => {
    await setup([outlet("a", "Cabang A")], []);
    expect(screen.getByText("Outlet tambahan")).toBeTruthy();
    expect(screen.getByText(new RegExp(`Produk dibuat di Pusat .* Maksimal ${MAX_PRODUCT_OUTLETS} outlet`))).toBeTruthy();
  });

  it("memilih outlet menambahkannya ke daftar", async () => {
    const { onChange } = await setup([outlet("a", "Cabang A"), outlet("b", "Cabang B")], ["a"]);
    await fireEvent.press(screen.getByText("Cabang B"));
    expect(onChange).toHaveBeenCalledWith(["a", "b"]);
  });

  it("menekan outlet terpilih melepasnya", async () => {
    const { onChange } = await setup([outlet("a", "Cabang A"), outlet("b", "Cabang B")], ["a", "b"]);
    await fireEvent.press(screen.getByText("Cabang A"));
    expect(onChange).toHaveBeenCalledWith(["b"]);
  });

  it("outlet nonaktif diberi label (Nonaktif)", async () => {
    await setup([outlet("x", "Cabang X", "INACTIVE")], []);
    expect(screen.getByText("Cabang X (Nonaktif)")).toBeTruthy();
  });

  it("saat batas tercapai, outlet yang belum dipilih dinonaktifkan tetapi yang terpilih tetap bisa dilepas", async () => {
    const ids = Array.from({ length: MAX_PRODUCT_OUTLETS - 1 }, (_, i) => `o${i}`);
    const list = [...ids.map((id) => outlet(id, `Outlet ${id}`)), outlet("extra", "Outlet Ekstra")];
    const { onChange } = await setup(list, ids);
    await fireEvent.press(screen.getByText("Outlet Ekstra"));
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Outlet o0"));
    expect(onChange).toHaveBeenCalledWith(ids.slice(1));
  });

  it("tombol Selesai menutup sheet", async () => {
    const { onClose } = await setup([], []);
    await fireEvent.press(screen.getByText("Selesai"));
    expect(onClose).toHaveBeenCalled();
  });
});
