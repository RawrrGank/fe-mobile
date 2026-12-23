import { useEffect, useState } from "react";

/** Seconds left until `targetIso`, ticking every second. 0 when passed or missing. */
export function useCountdown(targetIso?: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // Tanpa target tidak perlu interval (hindari re-render tiap detik).
    if (!targetIso) return;
    const sync = setTimeout(() => setNow(Date.now()), 0); // segarkan `now` bila target baru muncul
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(sync);
      clearInterval(t);
    };
  }, [targetIso]);

  if (!targetIso) return 0;
  return Math.max(0, Math.ceil((new Date(targetIso).getTime() - now) / 1000));
}

export const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
