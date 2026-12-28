import type { ReactNode } from "react";

import { SessionSplash } from "@/components/splash/session-loading";
import { useAllHydrated } from "@/store/hydration";
import { useAuthStore } from "@/store/session-store";

/** Menahan UI sampai sesi dan simpanan lain selesai dibaca, agar tidak ada kedipan layar Login. */
export function HydrationGate({ children }: { children: ReactNode }) {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const storesReady = useAllHydrated();
  if (!hasHydrated || !storesReady) {
    return <SessionSplash />;
  }
  return children;
}
