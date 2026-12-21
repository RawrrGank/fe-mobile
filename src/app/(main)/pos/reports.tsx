import { SalesScreen } from "@/components/pos/sales";

/** Laporan penjualan POS (POS-08/11/12) — opens Penjualan on Ringkasan (Part 6 Arah B). Refund dicatat pada tanggal refund. */
export default function Reports() {
  return <SalesScreen initialSegment="summary" />;
}
