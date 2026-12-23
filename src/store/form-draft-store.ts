import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { appStorage } from "@/lib/persist-storage";
import type { BundleComponentInput, ProductType } from "@/services/pos";

export type ProductFormValues = {
  name: string;
  categoryId: string;
  sku: string;
  sellPrice: string;
  costPrice: string;
  unit: string;
  description: string;
  unlimitedStock: boolean;
  initialStock: string;
  minStockThreshold: string;
  productType: ProductType;
  components: BundleComponentInput[];
};

export type OutletFormValues = {
  name: string;
  qrisName: string;
  address: string;
  city: string;
  coordinates: string;
  accountId: string;
};

type State = {
  product: { form: ProductFormValues; outletId: string | null } | null;
  outlet: OutletFormValues | null;
  setProduct: (draft: State["product"]) => void;
  setOutlet: (draft: OutletFormValues | null) => void;
  reset: () => void;
};

/** Draf formulir TAMBAH produk dan outlet (tanpa foto), agar selamat bila app ditutup. Dibuang setelah tersimpan dan saat logout. */
export const useFormDraft = create<State>()(persist(immer((set) => ({
  product: null,
  outlet: null,
  setProduct: (product) => set({ product }),
  setOutlet: (outlet) => set({ outlet }),
  reset: () => set({ product: null, outlet: null }),
})), {
  name: "form-drafts",
  version: 1,
  storage: appStorage,
  partialize: ({ product, outlet }) => ({ product, outlet }),
}));
