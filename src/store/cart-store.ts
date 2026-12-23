import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import type { CartValidation, Discount } from "@/services/orders";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  /** stock known when the product was added; `undefined` = unlimited */
  max?: number;
  /** catatan produk ("Tanpa gula"), dikirim sebagai `items[].note` */
  note?: string;
};

type CartState = {
  items: CartItem[];
  note: string;
  discount?: Discount;
  add: (product: Omit<CartItem, "quantity">) => void;
  change: (productId: string, delta: number) => void;
  remove: (productId: string) => void;
  setNote: (note: string) => void;
  setItemNote: (productId: string, note: string) => void;
  setDiscount: (discount?: Discount) => void;
  /** Apply the server's latest price/stock (POS-02). Returns true when something changed. */
  applyValidation: (result: CartValidation) => boolean;
  clear: () => void;
};

const clamp = (quantity: number, max?: number) => (max === undefined ? quantity : Math.min(quantity, max));

/** Keranjang mode Kasir. Disimpan di perangkat agar selamat dari app ditutup; logout mengosongkannya. State diubah lewat Immer (draft mutable). */
export const useCart = create<CartState>()(persist(immer((set, get) => ({
  items: [],
  note: "",
  discount: undefined,
  add: (product) =>
    set((state) => {
      const existing = state.items.find((item) => item.productId === product.productId);
      if (existing) {
        Object.assign(existing, product);
        existing.quantity = clamp(existing.quantity + 1, product.max);
        return;
      }
      if (product.max !== undefined && product.max < 1) return;
      state.items.push({ ...product, quantity: 1 });
    }),
  change: (productId, delta) =>
    set((state) => {
      const item = state.items.find((entry) => entry.productId === productId);
      if (item) item.quantity = clamp(item.quantity + delta, item.max);
      state.items = state.items.filter((entry) => entry.quantity > 0);
    }),
  remove: (productId) =>
    set((state) => {
      state.items = state.items.filter((item) => item.productId !== productId);
    }),
  setNote: (note) => set({ note }),
  setItemNote: (productId, note) =>
    set((state) => {
      const item = state.items.find((entry) => entry.productId === productId);
      if (item) item.note = note;
    }),
  setDiscount: (discount) => set({ discount }),
  applyValidation: (result) => {
    let changed = false;
    const items: CartItem[] = [];
    for (const item of get().items) {
      const line = result.lines.find((entry) => entry.productId === item.productId);
      if (!line) {
        items.push(item);
        continue;
      }
      const max = line.available;
      const unavailable = line.ok === false && (line.available ?? 0) <= 0;
      const price = line.sellPrice ?? item.price;
      const quantity = unavailable ? 0 : clamp(item.quantity, max);
      if (price !== item.price || quantity !== item.quantity || line.ok === false) changed = true;
      if (quantity > 0) items.push({ ...item, name: line.name ?? item.name, price, quantity, max });
    }
    set({ items });
    return changed;
  },
  clear: () => set({ items: [], note: "", discount: undefined }),
})), {
  name: "pos-cart",
  version: 1,
  storage: createJSONStorage(() => AsyncStorage),
  partialize: ({ items, note, discount }) => ({ items, note, discount }),
}));

export const cartTotals = (items: CartItem[]) => ({
  count: items.reduce((sum, item) => sum + item.quantity, 0),
  gross: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
});
