import type { Discount } from "@/services/orders";

/** Batas diskon kasir (persen dari subtotal) selama OWNER belum menetapkan yang lebih rendah. */
export const DEFAULT_CASHIER_DISCOUNT_PERCENT = 100;

/** Batas diskon pengguna dalam persen. OWNER tidak dibatasi. */
export const discountLimitOf = (user: { role?: string; maxDiscountPercent?: number | null } | null) =>
  user?.role === "CASHIER" ? user.maxDiscountPercent ?? DEFAULT_CASHIER_DISCOUNT_PERCENT : 100;

/** Berlaku untuk diskon rupiah dan persen, supaya batas tidak bisa dilewati dengan mengganti jenis diskon. */
export function exceedsDiscountLimit(gross: number, discount: Discount | undefined, limitPercent: number) {
  if (!discount || discount.value <= 0) return false;
  return discount.type === "PERCENT" ? discount.value > limitPercent : discount.value > Math.floor((gross * limitPercent) / 100);
}
