import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useCart } from "@/store/cart-store";
import { CartLines } from "../cart-lines";

const reset = () => act(async () => { useCart.setState({ items: [], note: "", discount: undefined }); });

describe("CartLines", () => {
  beforeEach(reset);

  it("keranjang kosong menampilkan pesan", async () => {
    await render(<CartLines />);
    expect(screen.getByText("Keranjang kosong. Pilih produk dari katalog.")).toBeTruthy();
  });

  it("menampilkan nama, harga satuan, dan subtotal baris", async () => {
    await act(async () => { useCart.setState({ items: [{ productId: "p1", name: "Kopi", price: 10000, quantity: 3 }] }); });
    await render(<CartLines />);
    expect(screen.getByText("Kopi")).toBeTruthy();
    expect(screen.getByText("Rp10.000")).toBeTruthy();
    expect(screen.getByText("Rp30.000")).toBeTruthy();
  });

  it("tambah dan kurangi mengubah kuantitas di store", async () => {
    await act(async () => { useCart.setState({ items: [{ productId: "p1", name: "Kopi", price: 10000, quantity: 2 }] }); });
    await render(<CartLines />);
    await fireEvent.press(screen.getByLabelText("Tambah Kopi"));
    expect(useCart.getState().items[0].quantity).toBe(3);
    await fireEvent.press(screen.getByLabelText("Kurangi Kopi"));
    await fireEvent.press(screen.getByLabelText("Kurangi Kopi"));
    expect(useCart.getState().items[0].quantity).toBe(1);
  });

  it("kuantitas nol menghapus baris dan menampilkan keranjang kosong", async () => {
    await act(async () => { useCart.setState({ items: [{ productId: "p1", name: "Kopi", price: 10000, quantity: 1 }] }); });
    await render(<CartLines />);
    await fireEvent.press(screen.getByLabelText("Kurangi Kopi"));
    expect(useCart.getState().items).toHaveLength(0);
    expect(screen.getByText(/Keranjang kosong/)).toBeTruthy();
  });

  it("tambah dinonaktifkan saat mencapai stok maksimum", async () => {
    await act(async () => { useCart.setState({ items: [{ productId: "p1", name: "Kopi", price: 10000, quantity: 2, max: 2 }] }); });
    await render(<CartLines />);
    await fireEvent.press(screen.getByLabelText("Tambah Kopi"));
    expect(useCart.getState().items[0].quantity).toBe(2);
  });

  it("tombol hapus membuang baris", async () => {
    await act(async () => {
      useCart.setState({ items: [
        { productId: "p1", name: "Kopi", price: 10000, quantity: 1 },
        { productId: "p2", name: "Teh", price: 8000, quantity: 1 },
      ] });
    });
    await render(<CartLines />);
    await fireEvent.press(screen.getByLabelText("Hapus Kopi"));
    expect(useCart.getState().items.map((i) => i.productId)).toEqual(["p2"]);
  });

  it("panel geser Hapus membuang baris tanpa menggandakan tombol untuk pembaca layar", async () => {
    await act(async () => {
      useCart.setState({ items: [
        { productId: "p1", name: "Kopi", price: 10000, quantity: 1 },
        { productId: "p2", name: "Teh", price: 8000, quantity: 1 },
      ] });
    });
    await render(<CartLines />);
    expect(screen.getAllByLabelText("Hapus Kopi")).toHaveLength(1);
    const swipeActions = screen.getAllByTestId("btn-swipe-delete", { includeHiddenElements: true });
    expect(swipeActions).toHaveLength(2);
    await fireEvent.press(swipeActions[0]);
    expect(useCart.getState().items.map((i) => i.productId)).toEqual(["p2"]);
  });

  it("catatan produk tampil sebagai teks bila tidak bisa diedit", async () => {
    await act(async () => { useCart.setState({ items: [{ productId: "p1", name: "Kopi", price: 10000, quantity: 1, note: "Tanpa gula" }] }); });
    await render(<CartLines />);
    expect(screen.getByText(/Catatan: Tanpa gula/)).toBeTruthy();
  });
});
