import { Redirect, Stack, usePathname } from "expo-router";
import { useEffect, useState } from "react";

import { ErrorView, LoadingView } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { refreshPosStatus, usePos } from "@/store/pos-store";

/**
 * POS menu is only reachable while the module is active (FEAT-02, HOME-03).
 * The activation screen (`/pos`) stays open so the owner can turn it on.
 */
export default function PosLayout() {
  const active = usePos((s) => s.active);
  const pathname = usePathname();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const onIndex = pathname === "/pos";

  useEffect(() => {
    if (active !== undefined) return;
    let alive = true;
    refreshPosStatus().catch((failure: unknown) => {
      if (alive) setError(errorMessage(failure, "Status Kasir (POS) belum bisa dimuat."));
    });
    return () => { alive = false; };
  }, [active, attempt]);

  if (active === undefined) {
    return error ? <ErrorView message={error} onRetry={() => { setError(""); setAttempt((n) => n + 1); }} /> : <LoadingView />;
  }
  if (!active && !onIndex) return <Redirect href="/pos" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
