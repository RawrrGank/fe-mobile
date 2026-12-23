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

/** Alamat, titik lokasi, dan rekening tidak ditulis ke AsyncStorage (tidak terenkripsi). */
const withoutSensitive = (outlet: OutletFormValues | null) =>
  outlet && { ...outlet, address: "", coordinates: "", accountId: "" };

/**
 * Draf formulir TAMBAH produk dan outlet (tanpa foto), agar selamat bila app ditutup. Dibuang setelah tersimpan dan saat logout.
 * Data sensitif outlet hanya ada di memori: setelah app ditutup, pengguna mengisinya lagi.
 */
export const useFormDraft = create<State>()(persist(immer((set) => ({
  product: null,
  outlet: null,
  setProduct: (product) => set({ product }),
  setOutlet: (outlet) => set({ outlet }),
  reset: () => set({ product: null, outlet: null }),
})), {
  name: "form-drafts",
  version: 2,
  storage: appStorage,
  partialize: ({ product, outlet }) => ({ product, outlet: withoutSensitive(outlet) }),
  // Draf versi 1 masih memuat data sensitif; buang saat dibaca (lalu ditulis ulang oleh persist).
  migrate: (saved) => {
    const { product, outlet } = saved as Pick<State, "product" | "outlet">;
    return { product, outlet: withoutSensitive(outlet) } as State;
  },
}));
