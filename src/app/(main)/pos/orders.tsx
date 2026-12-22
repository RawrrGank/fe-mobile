import { Redirect, useLocalSearchParams } from "expo-router";

/** Riwayat transaksi POS (POS-07) kini tab Transaksi di halaman Laporan; route lama tetap ada untuk tautan yang tersimpan. */
export default function PosOrders() {
  const params = useLocalSearchParams<{ status?: string }>();
  return <Redirect href={{ pathname: "/reports", params: { tab: "orders", ...(params.status === "PENDING" ? { status: "PENDING" } : {}) } }} />;
}
