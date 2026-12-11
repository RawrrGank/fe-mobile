import { create } from "zustand";

import { pos } from "@/services/pos";

/** POS module status for the signed-in merchant (FEAT-01/02). `undefined` = not loaded yet. */
export const usePos = create<{ active?: boolean; reset: () => void }>((set) => ({
  active: undefined,
  reset: () => set({ active: undefined }),
}));

export const setPosActive = (active: boolean) => usePos.setState({ active });

export async function refreshPosStatus() {
  const status = await pos.status();
  setPosActive(!!status.posActive);
  return !!status.posActive;
}
