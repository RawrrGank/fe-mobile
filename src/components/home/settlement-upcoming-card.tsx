import { AppText, Card } from "@/components/ui";
import { dateLong, rupiah, timeWib, wibDay } from "@/lib/format";
import type { SettlementUpcoming } from "@/services/settlements";
import { colors } from "@/theme";

type Props = {
  upcoming: SettlementUpcoming;
  fetchedAt: Date;
};

export function SettlementUpcomingCard({ upcoming, fetchedAt }: Props) {
  const { account, nextSettlementAt, pendingCount, pendingNet } = upcoming;
  const nextTime = `${timeWib(nextSettlementAt)} WIB`;
  const nextLabel = wibDay(new Date(nextSettlementAt)) === wibDay(fetchedAt)
    ? nextTime
    : `${dateLong(nextSettlementAt, "Asia/Jakarta")} · ${nextTime}`;
  const lastFour = account?.accountNumberMasked.match(/\d{4}$/)?.[0];
  const destination = lastFour ? `BNI ••${lastFour}` : "rekening BNI";
  let description = "Belum ada dana menunggu pencairan.";

  if (!account) {
    description = "Rekening pencairan belum terhubung.";
  } else if (account.status === "INACTIVE") {
    description = `Rekening ${destination} nonaktif.`;
  } else if (pendingCount > 0) {
    description = `${rupiah(pendingNet)} menunggu dikirim ke ${destination}`;
  }

  return (
    <Card style={{ backgroundColor: colors.surface, paddingVertical: 12, gap: 2 }}>
      <AppText variant="h2" accessibilityRole="header">Settlement berikutnya {nextLabel}</AppText>
      <AppText color={colors.muted}>{description}</AppText>
    </Card>
  );
}
