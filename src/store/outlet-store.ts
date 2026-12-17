import { create } from "zustand";

type OutletState = {
  selectedOutletId: string | null;
  checkoutOutletId: string | null;
  revision: number;
  select: (id: string | null) => void;
  selectCheckout: (id: string | null) => void;
  invalidate: () => void;
  reset: () => void;
};

export const useOutletStore = create<OutletState>((set) => ({
  selectedOutletId: null,
  checkoutOutletId: null,
  revision: 0,
  select: (selectedOutletId) => set({ selectedOutletId }),
  selectCheckout: (checkoutOutletId) => set({ checkoutOutletId }),
  invalidate: () => set(({ revision }) => ({ revision: revision + 1 })),
  reset: () => set({ selectedOutletId: null, checkoutOutletId: null }),
}));
