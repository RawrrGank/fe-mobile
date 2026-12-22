import { Redirect } from "expo-router";

/** Laporan penjualan kini tab Penjualan di halaman Laporan; route lama tetap ada untuk tautan yang tersimpan. */
export default function PosReports() {
  return <Redirect href={{ pathname: "/reports", params: { tab: "sales" } }} />;
}
