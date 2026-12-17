import { AppText, Card, InfoRow } from "@/components/ui";
import { dateLong, rupiah, timeWib, wibDay } from "@/lib/format";
import type { SettlementUpcoming } from "@/services/settlements";
import { colors } from "@/theme";

type Props = {
  upcoming: SettlementUpcoming;
  fetchedAt: Date;
  allOutlets?: boolean;
};

export function SettlementUpcomingCard({ upcoming, fetchedAt, allOutlets }: Props) {
  const { account, nextSettlementAt, pendingCount, pendingNet } = upcoming;
  const nextTime = `${timeWib(nextSettlementAt)} WIB`;
  const nextLabel = wibDay(new Date(nextSettlementAt)) === wibDay(fetchedAt)
    ? nextTime
    : `${dateLong(nextSettlementAt, "Asia/Jakarta")} · ${nextTime}`;
  const lastFour = account?.accountNumberMasked.match(/\d{4}$/)?.[0];
  const destination = lastFour ? `BNI ••${lastFour}` : "rekening BNI";
  let description = "Belum ada dana menunggu pencairan.";

  if (!account) {
    description = `${pendingCount > 0 ? `${rupiah(pendingNet)} menunggu pencairan. ` : ""}Rekening pencairan belum terhubung.`;
  } else if (account.status === "INACTIVE") {
    description = `${pendingCount > 0 ? `${rupiah(pendingNet)} menunggu pencairan. ` : ""}Rekening ${destination} nonaktif.`;
  } else if (pendingCount > 0) {
    description = `${rupiah(pendingNet)} menunggu dikirim ke ${destination}`;
  } else {
    description = `Belum ada dana menunggu pencairan ke ${destination}.`;
  }

  return (
    <Card style={{ backgroundColor: colors.surface, paddingVertical: 12, gap: 2 }}>
      <AppText variant="h2" accessibilityRole="header">Settlement berikutnya {nextLabel}</AppText>
      <AppText color={colors.muted}>{allOutlets
        ? pendingCount ? `${rupiah(pendingNet)} menunggu pencairan dari ${pendingCount} transaksi.` : "Belum ada dana menunggu pencairan."
        : description}</AppText>
      {allOutlets ? upcoming.byOutlet?.map((row) => (
        <InfoRow key={row.outlet.id} label={row.outlet.name}
          value={`${rupiah(row.pendingNet)} · ${row.account ? row.account.accountNumberMasked + (row.account.status === "INACTIVE" ? " (Nonaktif)" : "") : "Rekening belum terhubung"}`} />
      )) : null}
    </Card>
  );
}
