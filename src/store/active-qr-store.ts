import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { appStorage } from "@/lib/persist-storage";
import type { OutletRef } from "@/types";

import { useSession } from "./session-store";

/** QR bernominal yang dibuat di perangkat ini dan belum selesai (T-1). Daftar QR hanya di memori sesi; hanya draf nominal (T-8) yang disimpan di perangkat. */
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

export const useActiveQr = create<State>()(persist(immer((set) => ({
  items: [],
  draft: { ...emptyDraft },
  add: (qr) =>
    set((state) => {
      state.items = [qr, ...state.items.filter((item) => item.paymentId !== qr.paymentId)];
    }),
  remove: (paymentId) =>
    set((state) => {
      state.items = state.items.filter((item) => item.paymentId !== paymentId);
    }),
  setDraft: (draft) =>
    set((state) => {
      Object.assign(state.draft, draft);
    }),
  clearDraft: () => set({ draft: { ...emptyDraft } }),
  reset: () => set({ items: [], draft: { ...emptyDraft } }),
})), {
  name: "active-qr-draft",
  version: 1,
  storage: appStorage,
  partialize: ({ draft }) => ({ draft }),
}));

useSession.subscribe((current, previous) => {
  if (!current.user && previous.user) useActiveQr.getState().reset();
});

export const secondsLeft = (validityPeriod?: string | null, now = Date.now()) =>
  validityPeriod ? Math.max(0, Math.ceil((Date.parse(validityPeriod) - now) / 1000) || 0) : undefined;

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
