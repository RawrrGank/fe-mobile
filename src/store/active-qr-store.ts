import { create } from "zustand";

import type { OutletRef } from "@/types";

import { useSession } from "./session-store";

/** QR bernominal yang dibuat di perangkat ini dan belum selesai. Hanya di memori sesi (T-1). */
export type ActiveQr = {
  paymentId: string;
  outlet: OutletRef | null;
  amount: number;
  qrString: string;
  validityPeriod: string;
  note?: string;
};

type State = {
  items: ActiveQr[];
  /** Nominal yang belum dibuatkan QR-nya (T-8). */
  draft: { amount: string; note: string };
  add: (qr: ActiveQr) => void;
  remove: (paymentId: string) => void;
  setDraft: (draft: Partial<State["draft"]>) => void;
  clearDraft: () => void;
  reset: () => void;
};

const emptyDraft = { amount: "", note: "" };

export const useActiveQr = create<State>((set) => ({
  items: [],
  draft: emptyDraft,
  add: (qr) => set((state) => ({ items: [qr, ...state.items.filter((item) => item.paymentId !== qr.paymentId)] })),
  remove: (paymentId) => set((state) => ({ items: state.items.filter((item) => item.paymentId !== paymentId) })),
  setDraft: (draft) => set((state) => ({ draft: { ...state.draft, ...draft } })),
  clearDraft: () => set({ draft: emptyDraft }),
  reset: () => set({ items: [], draft: emptyDraft }),
}));

useSession.subscribe((current, previous) => {
  if (!current.user && previous.user) useActiveQr.getState().reset();
});

export const secondsLeft = (validityPeriod?: string | null, now = Date.now()) =>
  validityPeriod ? Math.max(0, Math.ceil((Date.parse(validityPeriod) - now) / 1000) || 0) : undefined;

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
