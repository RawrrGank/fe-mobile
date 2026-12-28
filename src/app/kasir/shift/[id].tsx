import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Share, StyleSheet, View } from "react-native";

import { differenceColor, differenceLabel, shiftPeriod, ShiftSummary, shiftText } from "@/components/pos/shift-summary";
import { AppText, Button, ErrorView, InfoRow, LoadingView, Screen } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { rupiah } from "@/lib/format";
import { shifts, shiftsEnabled } from "@/services/shifts";
import { colors, fonts, radius } from "@/theme";

const back = () => (router.canGoBack() ? router.back() : router.replace("/kasir/shift"));

/** Rekap satu shift yang sudah ditutup. */
export default function ShiftDetailScreen() {
  return shiftsEnabled ? <ShiftDetail /> : <Redirect href="/kasir" />;
}

function ShiftDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value: shift, error, retry } = useApiQuery(["shifts", "detail", id], () => shifts.detail(id), { enabled: !!id });

  if (!shift) return <Screen title="Rekap shift" back={back}>{error ? <ErrorView message={error} onRetry={retry} /> : <LoadingView />}</Screen>;
  const difference = shift.difference;
  return (
    <Screen title="Rekap shift" back={back} footer={shift.status === "CLOSED" ? (
      // Menutup menu bagikan bukan galat, jadi penolakannya diabaikan.
      <Button title="Bagikan rekap" icon="share" variant="outline" testID="btn-share-shift"
        onPress={() => void Share.share({ message: shiftText(shift), title: "Rekap shift" }).catch(() => undefined)} />
    ) : undefined}>
      <View style={styles.head}>
        <AppText variant="small" color={colors.muted}>{shift.status === "CLOSED" ? "Selisih uang laci" : "Shift masih berjalan"}</AppText>
        {difference != null ? <AppText style={styles.amount} color={differenceColor(difference)} testID="shift-result">{differenceLabel(difference)}</AppText> : null}
        <AppText variant="caption" color={colors.muted}>{`${shift.outlet.name} · ${shift.cashierName}`}</AppText>
        <AppText variant="caption" color={colors.muted}>{shiftPeriod(shift)}</AppText>
      </View>
      <View style={styles.card}>
        <ShiftSummary shift={shift} />
      </View>
      {shift.countedCash != null ? (
        <View style={styles.card}>
          <InfoRow label="Uang yang dihitung" value={rupiah(shift.countedCash)} strong last={!shift.note} />
          {shift.note ? <InfoRow label="Catatan" value={shift.note} last /> : null}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: "center", gap: 2 },
  amount: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 38 },
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 6 },
});
