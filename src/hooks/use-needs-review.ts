import { useApiQuery } from "@/hooks/use-api-query";
import { payments, type PaymentDetail } from "@/services/payments";

/**
 * Pembayaran masuk yang perlu ditinjau. Backend bisa mengirimnya tanpa outlet, sehingga filter outlet di server
 * akan menyembunyikannya. Karena itu semua outlet diminta, lalu yang jelas milik outlet lain disaring di sini.
 */
export const inOutletOrUnknown = (outletId: string | null) => (item: PaymentDetail) =>
  !outletId || !item.outlet || item.outlet.id === outletId;

export function useNeedsReview(outletId: string | null) {
  const { value, refresh } = useApiQuery(["payments", "needs-review"], () => payments.list({ outletId: null, page: 1, status: "NEEDS_REVIEW" }));
  const items = (value?.data ?? []).filter(inOutletOrUnknown(outletId));
  const more = (value?.meta.totalPages ?? 1) > 1;
  const count = !outletId && value?.meta.total != null ? String(value.meta.total) : `${items.length}${more ? "+" : ""}`;
  return { items, count, refresh };
}
