import { useLocalSearchParams } from "expo-router";

import { SalesScreen } from "@/components/pos/sales";

/** Riwayat transaksi semua kasir (POS-07) — opens Penjualan on Transaksi (Part 6 Arah B). Detail dan refund ada di layar order. */
export default function PosOrders() {
  const params = useLocalSearchParams<{ status?: string }>();
  return <SalesScreen initialSegment="orders" initialFilter={params.status === "PENDING" ? { status: "PENDING" } : undefined} />;
}
