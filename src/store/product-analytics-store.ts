import { randomUUID } from "expo-crypto";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { appStorage } from "@/lib/persist-storage";
import type { QueuedEvent } from "@/services/product-analytics";

/** Batas antrean saat HP lama tidak tersambung; yang terlama dibuang. */
export const MAX_QUEUE = 200;

/** Milik perangkat, bukan akun: tidak memuat identitas pengguna, jadi bertahan setelah logout. */
type ProductAnalyticsState = {
  /** ID acak pemasangan aplikasi; tidak terkait dengan perangkat, akun, atau merchant. */
  installId: string;
  optedOut: boolean;
  queue: QueuedEvent[];
  enqueue: (event: QueuedEvent) => void;
  drop: (ids: string[]) => void;
  setOptedOut: (optedOut: boolean) => void;
};

export const useProductAnalyticsStore = create<ProductAnalyticsState>()(persist((set) => ({
  installId: randomUUID(),
  optedOut: false,
  queue: [],
  enqueue: (event) => set(({ queue }) => ({ queue: [...queue, event].slice(-MAX_QUEUE) })),
  drop: (ids) => set(({ queue }) => ({ queue: queue.filter(({ id }) => !ids.includes(id)) })),
  // Mematikan juga membuang antrean dan mengganti ID, sehingga data berikutnya tidak bisa disambung dengan yang lama.
  setOptedOut: (optedOut) => set(optedOut ? { optedOut, queue: [], installId: randomUUID() } : { optedOut }),
}), {
  name: "product-analytics",
  version: 1,
  storage: appStorage,
  partialize: ({ installId, optedOut, queue }) => ({ installId, optedOut, queue }),
}));
