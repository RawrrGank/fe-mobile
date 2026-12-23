import { cartTotals, useCart } from "@/store/cart-store";

const kopi = { productId: "p1", name: "Kopi", price: 12000 };

beforeEach(() => useCart.getState().clear());

describe("cart-store (Zustand + Immer)", () => {
  it("menambah produk baru lalu menaikkan jumlah bila ditambah lagi", () => {
    useCart.getState().add(kopi);
    useCart.getState().add(kopi);
    expect(useCart.getState().items).toEqual([{ ...kopi, quantity: 2 }]);
  });

  it("tidak melewati batas stok", () => {
    useCart.getState().add({ ...kopi, max: 2 });
    useCart.getState().change("p1", 5);
    expect(useCart.getState().items[0].quantity).toBe(2);
  });

  it("menolak produk yang stoknya habis", () => {
    useCart.getState().add({ ...kopi, max: 0 });
    expect(useCart.getState().items).toHaveLength(0);
  });

  it("menghapus baris saat jumlah menjadi nol", () => {
    useCart.getState().add(kopi);
    useCart.getState().change("p1", -1);
    expect(useCart.getState().items).toHaveLength(0);
  });

  it("tidak memutasi state lama (immutability Immer)", () => {
    useCart.getState().add(kopi);
    const before = useCart.getState().items;
    useCart.getState().add(kopi);
    expect(before[0].quantity).toBe(1);
    expect(useCart.getState().items).not.toBe(before);
  });

  it("menghitung total dan clear mengosongkan keranjang", () => {
    useCart.getState().add(kopi);
    useCart.getState().add(kopi);
    expect(cartTotals(useCart.getState().items)).toEqual({ count: 2, gross: 24000 });
    useCart.getState().clear();
    expect(useCart.getState().items).toEqual([]);
  });
});
