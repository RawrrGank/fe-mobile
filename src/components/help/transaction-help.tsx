import { router } from "expo-router";
import { View } from "react-native";

import { AppText, FlatRow } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useCopy } from "@/hooks/use-copy";
import { dateTime, rupiah } from "@/lib/format";
import { statusLabel, type PaymentDetail } from "@/services/payments";
import { support, supportTicketsEnabled } from "@/services/support";
import { fonts } from "@/theme";

import { TicketRow } from "./ticket-row";

/** Ringkasan untuk disebutkan ke bantuan (BL-03). Sengaja tanpa rekening, nama pembayar, dan data login. */
export const transactionSummary = (item: PaymentDetail) => [
  item.referenceNo ? `Nomor referensi: ${item.referenceNo}` : null,
  `ID transaksi: ${item.id}`,
  `Nominal: ${rupiah(item.amount)}`,
  `Status: ${statusLabel[item.status]}`,
  `Waktu: ${dateTime(item.completedAt ?? item.createdAt)}`,
  item.outlet ? `Outlet: ${item.outlet.name}` : null,
].filter(Boolean).join("\n");

/** Bagian bantuan di Detail Transaksi: pengaduan yang sudah ada tampil supaya tidak dibuat dua kali. */
export function TransactionHelp({ item }: { item: PaymentDetail }) {
  const { copied, copy } = useCopy();
  const { value } = useApiQuery(["support", "payment", item.id], () => support.list({ page: 1, paymentId: item.id }), { enabled: supportTicketsEnabled });
  const tickets = value?.data ?? [];
  const active = tickets.some((ticket) => ticket.status !== "RESOLVED" && ticket.status !== "CLOSED");
  return (
    <View>
      <AppText style={{ fontFamily: fonts.extrabold, fontSize: 16 }}>Ada masalah dengan transaksi ini?</AppText>
      {tickets.map((ticket) => <TicketRow key={ticket.id} ticket={ticket} />)}
      {supportTicketsEnabled && !active ? (
        <FlatRow icon="help" title="Laporkan masalah" subtitle="Data transaksi ini ikut terkirim" chevron testID="btn-report-transaction"
          onPress={() => router.push({ pathname: "/help/new", params: { paymentId: item.id } })} />
      ) : null}
      <FlatRow icon={copied ? "check" : "copy"} title={copied ? "Ringkasan disalin" : "Salin ringkasan transaksi"} bottomBorder={false}
        subtitle="Untuk dikirim saat menghubungi bantuan" onPress={() => copy("summary", transactionSummary(item))} testID="btn-copy-summary" />
    </View>
  );
}
