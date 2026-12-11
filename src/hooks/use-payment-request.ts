import { useCallback, useEffect, useState } from "react";

export function usePaymentRequest<T>(load: () => Promise<T>) {
  const [result, setResult] = useState<{ load?: () => Promise<T>; attempt?: number; value?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    void load().then((value) => {
      if (active) setResult({ load, attempt, value });
    }).catch((error: unknown) => {
      if (active) setResult({ load, attempt, error: error instanceof Error ? error.message : "Silakan coba lagi." });
    });
    return () => { active = false; };
  }, [load, attempt]);

  const current = result.load === load && result.attempt === attempt ? result : {};
  return { value: current.value, error: current.error, retry };
}
