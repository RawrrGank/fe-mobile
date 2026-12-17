import { create } from "zustand";

import { pos } from "@/services/pos";

import { useSession } from "./session-store";

/** POS module status for the signed-in merchant (FEAT-01/02). `undefined` = not loaded yet. */
export const usePos = create<{ active?: boolean; reset: () => void }>((set) => ({
  active: undefined,
  reset: () => set({ active: undefined }),
}));

useSession.subscribe((current, previous) => {
  if (!current.user && previous.user) usePos.getState().reset();
});

export const setPosActive = (active: boolean) => usePos.setState({ active });

export async function refreshPosStatus() {
  const user = useSession.getState().user;
  const status = await pos.status();
  if (useSession.getState().user === user) setPosActive(!!status.posActive);
  return !!status.posActive;
}
