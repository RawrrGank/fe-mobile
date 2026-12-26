import { useCallback } from "react";

import { rupiah } from "@/lib/format";
import { useUiStore } from "@/store/ui-store";

export const MASKED_AMOUNT = "Rp••••••";

/**
 * Pemformat nominal yang mengikuti tombol sembunyikan saldo. Pakai untuk saldo, uang masuk, dan settlement.
 * Harga produk, keranjang, checkout, dan struk tetap memakai `rupiah` karena harus terbaca saat bertransaksi.
 */
export function useMoney() {
  const visible = useUiStore((state) => state.balanceVisible);
  return useCallback((value: number) => (visible ? rupiah(value) : MASKED_AMOUNT), [visible]);
}
