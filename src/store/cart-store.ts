import { create } from "zustand";

import type { CartValidation, Discount } from "@/services/orders";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  /** stock known when the product was added; `undefined` = unlimited */
  max?: number;
};

type CartState = {
  items: CartItem[];
  note: string;
  discount?: Discount;
  add: (product: Omit<CartItem, "quantity">) => void;
  change: (productId: string, delta: number) => void;
  remove: (productId: string) => void;
  setNote: (note: string) => void;
  setDiscount: (discount?: Discount) => void;
  /** Apply the server's latest price/stock (POS-02). Returns true when something changed. */
  applyValidation: (result: CartValidation) => boolean;
  clear: () => void;
};

const clamp = (quantity: number, max?: number) => (max === undefined ? quantity : Math.min(quantity, max));

/** Keranjang mode Kasir. Kept in memory only; logout clears it. */
export const useCart = create<CartState>((set, get) => ({
  items: [],
  note: "",
  discount: undefined,
  add: (product) =>
    set((state) => {
      const existing = state.items.find((item) => item.productId === product.productId);
      if (existing) {
        return {
          items: state.items.map((item) =>
            item.productId === product.productId ? { ...item, ...product, quantity: clamp(item.quantity + 1, product.max) } : item,
          ),
        };
      }
      if (product.max !== undefined && product.max < 1) return {};
      return { items: [...state.items, { ...product, quantity: 1 }] };
    }),
  change: (productId, delta) =>
    set((state) => ({
      items: state.items
        .map((item) => (item.productId === productId ? { ...item, quantity: clamp(item.quantity + delta, item.max) } : item))
        .filter((item) => item.quantity > 0),
    })),
  remove: (productId) => set((state) => ({ items: state.items.filter((item) => item.productId !== productId) })),
  setNote: (note) => set({ note }),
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
}));

export const cartTotals = (items: CartItem[]) => ({
  count: items.reduce((sum, item) => sum + item.quantity, 0),
  gross: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
});
