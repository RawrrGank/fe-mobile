import * as Clipboard from "expo-clipboard";
import { useCallback, useEffect, useRef, useState } from "react";

/** Salin teks ke papan klip; `copied` berisi kunci yang baru disalin selama 1,5 detik. */
export function useCopy() {
  const [copied, setCopied] = useState<string>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback((key: string, text: string) => {
    void Clipboard.setStringAsync(text).then(() => {
      setCopied(key);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(undefined), 1500);
    });
  }, []);
  return { copied, copy };
}
