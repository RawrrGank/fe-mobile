import { queryOptions } from "@tanstack/react-query";

import { payments } from "@/services/payments";

/** Status satu pembayaran QR, dipakai bersama layar QR dan baris "QR menunggu" di Beranda. */
export const paymentStatusQuery = (paymentId: string) =>
  queryOptions({ queryKey: ["payment-status", paymentId], queryFn: () => payments.detail(paymentId), staleTime: 0 });
