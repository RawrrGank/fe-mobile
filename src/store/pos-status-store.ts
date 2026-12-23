import { create } from "zustand";

/** POS module status for the signed-in merchant (FEAT-01/02). `undefined` = not loaded yet. */
export const usePos = create<{ active?: boolean; reset: () => void }>((set) => ({
  active: undefined,
  reset: () => set({ active: undefined }),
}));

export const setPosActive = (active: boolean) => usePos.setState({ active });
