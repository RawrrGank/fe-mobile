import { randomUUID } from "expo-crypto";
import { useCallback, useRef } from "react";

/**
 * Kunci idempotensi untuk pengiriman formulir. Isi yang sama memakai kunci yang sama, sehingga mencoba lagi
 * setelah koneksi putus tidak mengirim dua kali; isi yang berubah mendapat kunci baru.
 */
export function useRequestId() {
  const last = useRef<{ payload: string; id: string } | null>(null);
  const idFor = useCallback((payload: unknown) => {
    const key = JSON.stringify(payload);
    if (last.current?.payload !== key) last.current = { payload: key, id: randomUUID() };
    return last.current.id;
  }, []);
  /** Panggil setelah berhasil, supaya isi yang sama bisa dikirim lagi dengan sengaja. */
  const reset = useCallback(() => { last.current = null; }, []);
  return { idFor, reset };
}
