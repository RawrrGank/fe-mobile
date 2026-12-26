import { Redirect, Stack, useSegments } from "expo-router";
import { useEffect, useState } from "react";

import { ErrorView, LoadingView } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { refreshPosStatus, usePos } from "@/store/pos-store";
import { isCashier, useAuthStore } from "@/store/session-store";

/**
 * Mode Kasir for CASHIER and for OWNER without re-login (FEAT-01, AUTH-07).
 * The main /kasir screen (QRIS) and the profile stay open for an owner without the POS module;
 * every other POS route still redirects to /pos.
 * A cashier with an initial password must change it first (AUTH-05, CSH-02).
 */
export default function KasirLayout() {
  const user = useAuthStore((s) => s.user);
  const active = usePos((s) => s.active);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const segments = useSegments() as string[];
  const posRoute = segments[0] === "kasir" && !!segments[1] && !["index", "profile"].includes(segments[1]);
  const owner = !!user && !isCashier(user) && user.merchantAccess !== false;

  useEffect(() => {
    if (!owner || active !== undefined) return;
    let alive = true;
    refreshPosStatus().catch((failure: unknown) => alive && setError(errorMessage(failure)));
    return () => { alive = false; };
  }, [owner, active, attempt]);

  if (!user) return <Redirect href="/login" />;
  if (user.merchantAccess === false) return <Redirect href="/onboarding/status" />;
  if (isCashier(user) && user.mustChangePassword) return <Redirect href="/change-password" />;
  if (owner) {
    if (error) return <ErrorView message={error} onRetry={() => { setError(""); setAttempt((n) => n + 1); }} />;
    if (active === undefined) return <LoadingView />;
    if (!active && posRoute) return <Redirect href="/pos" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
