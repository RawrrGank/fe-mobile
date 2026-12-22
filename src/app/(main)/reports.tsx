import { useLocalSearchParams } from "expo-router";

import { ReportsScreen, type ReportsTab } from "@/components/reports";

const TABS: ReportsTab[] = ["income", "sales", "orders"];

/**
 * Laporan (ANL-01–05, POS-07/08/11/12): Uang masuk, Penjualan, dan Transaksi dalam satu halaman.
 * `tab` memilih tab awal; `status=PENDING` membuka Transaksi dengan filter order menunggu pembayaran.
 */
export default function Reports() {
  const params = useLocalSearchParams<{ tab?: string; status?: string }>();
  const tab = TABS.find((value) => value === params.tab);
  return <ReportsScreen initialTab={tab} initialFilter={params.status === "PENDING" ? { status: "PENDING" } : undefined} />;
}
