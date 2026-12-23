import AsyncStorage from "@react-native-async-storage/async-storage";

import { cartTotals, useCart } from "@/store/cart-store";

const kopi = { productId: "p1", name: "Kopi", price: 12000 };
const teh = { productId: "p2", name: "Teh", price: 5000 };

beforeEach(() => useCart.getState().clear());

describe("cart-store (tambahan)", () => {
  it("menambah produk yang sudah ada memperbarui harga/nama dari produk terbaru", () => {
    useCart.getState().add(kopi);
    useCart.getState().add({ ...kopi, price: 15000, name: "Kopi Susu" });
    expect(useCart.getState().items).toEqual([{ productId: "p1", name: "Kopi Susu", price: 15000, quantity: 2 }]);
  });

  it("add pada baris yang sudah ada dibatasi stok terbaru", () => {
    useCart.getState().add({ ...kopi, max: 5 });
    useCart.getState().change("p1", 4);
    useCart.getState().add({ ...kopi, max: 3 });
    expect(useCart.getState().items[0].quantity).toBe(3);
  });

  it("change pada produk tidak dikenal tidak mengubah apa pun", () => {
    useCart.getState().add(kopi);
    useCart.getState().change("zzz", 3);
    expect(useCart.getState().items).toHaveLength(1);
    expect(useCart.getState().items[0].quantity).toBe(1);
  });

  it("remove menghapus satu baris saja", () => {
    useCart.getState().add(kopi);
    useCart.getState().add(teh);
    useCart.getState().remove("p1");
    expect(useCart.getState().items.map((i) => i.productId)).toEqual(["p2"]);
  });

  it("setNote, setItemNote, dan setDiscount tersimpan", () => {
    useCart.getState().add(kopi);
    useCart.getState().setNote("antar cepat");
    useCart.getState().setItemNote("p1", "Tanpa gula");
    useCart.getState().setItemNote("zzz", "abaikan");
    useCart.getState().setDiscount({ type: "PERCENT", value: 10 } as never);
    const s = useCart.getState();
    expect(s.note).toBe("antar cepat");
    expect(s.items[0].note).toBe("Tanpa gula");
    expect(s.discount).toEqual({ type: "PERCENT", value: 10 });
    s.setDiscount(undefined);
    expect(useCart.getState().discount).toBeUndefined();
  });

  it("clear mengosongkan item, catatan, dan diskon", () => {
    useCart.getState().add(kopi);
    useCart.getState().setNote("x");
    useCart.getState().setDiscount({ type: "AMOUNT", value: 1 } as never);
    useCart.getState().clear();
    expect(useCart.getState()).toMatchObject({ items: [], note: "", discount: undefined });
  });

  it("cartTotals menjumlah jumlah dan harga kotor", () => {
    expect(cartTotals([])).toEqual({ count: 0, gross: 0 });
    expect(cartTotals([{ ...kopi, quantity: 2 }, { ...teh, quantity: 3 }])).toEqual({ count: 5, gross: 39000 });
  });
});

describe("cart-store applyValidation", () => {
  const validation = (lines: object[]) => ({ lines }) as never;

  beforeEach(() => {
    useCart.getState().add(kopi);
    useCart.getState().change("p1", 2); // qty 3
  });

  it("tanpa perubahan mengembalikan false", () => {
    const changed = useCart.getState().applyValidation(validation([{ productId: "p1", ok: true, sellPrice: 12000, available: 10 }]));
    expect(changed).toBe(false);
    expect(useCart.getState().items[0]).toMatchObject({ quantity: 3, max: 10 });
  });

  it("harga berubah memperbarui harga dan mengembalikan true", () => {
    const changed = useCart.getState().applyValidation(validation([{ productId: "p1", ok: true, sellPrice: 13000, available: 10 }]));
    expect(changed).toBe(true);
    expect(useCart.getState().items[0].price).toBe(13000);
  });

  it("stok kurang memangkas jumlah", () => {
    const changed = useCart.getState().applyValidation(validation([{ productId: "p1", ok: false, available: 2 }]));
    expect(changed).toBe(true);
    expect(useCart.getState().items[0]).toMatchObject({ quantity: 2, max: 2 });
  });

  it("stok habis menghapus baris", () => {
    const changed = useCart.getState().applyValidation(validation([{ productId: "p1", ok: false, available: 0 }]));
    expect(changed).toBe(true);
    expect(useCart.getState().items).toEqual([]);
  });

  it("ok false tanpa available dianggap tidak tersedia", () => {
    useCart.getState().applyValidation(validation([{ productId: "p1", ok: false }]));
    expect(useCart.getState().items).toEqual([]);
  });

  it("memakai nama dari server dan mempertahankan baris yang tidak ada di hasil", () => {
    useCart.getState().add(teh);
    useCart.getState().applyValidation(validation([{ productId: "p1", ok: true, name: "Kopi Baru", sellPrice: 12000 }]));
    const items = useCart.getState().items;
    expect(items.find((i) => i.productId === "p1")?.name).toBe("Kopi Baru");
    expect(items.find((i) => i.productId === "p2")).toMatchObject({ quantity: 1 });
  });

  it("available tidak diberikan berarti stok tak terbatas", () => {
    useCart.getState().applyValidation(validation([{ productId: "p1", ok: true }]));
    expect(useCart.getState().items[0]).toMatchObject({ quantity: 3, max: undefined });
  });
});

describe("cart-store persist", () => {
  it("hanya menyimpan items, note, dan discount", async () => {
    useCart.getState().add(kopi);
    useCart.getState().setNote("catatan");
    await new Promise((r) => setImmediate(r));
    const saved = JSON.parse((await AsyncStorage.getItem("pos-cart")) as string);
    expect(saved.version).toBe(1);
    expect(Object.keys(saved.state).sort()).toEqual(["items", "note"]);
    expect(saved.state.note).toBe("catatan");
  });

  it("rehydrate memulihkan keranjang tersimpan", async () => {
    await AsyncStorage.setItem("pos-cart", JSON.stringify({ state: { items: [{ ...teh, quantity: 4 }], note: "n" }, version: 1 }));
    await useCart.persist.rehydrate();
    expect(useCart.getState().items).toEqual([{ ...teh, quantity: 4 }]);
    expect(useCart.getState().note).toBe("n");
  });
});
