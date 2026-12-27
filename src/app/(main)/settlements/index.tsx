import { router, useFocusEffect, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { OutletChip, SectionBand } from "@/components/pos/sales/controls";
import { DEFAULT_SCHEDULE, dot, SettlementTimeline } from "@/components/settlements";
import { BalanceToggle, AppText, Button, EmptyState, Notice, Screen, Segmented } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { nextRunLabel, timeWib, wibDay } from "@/lib/format";
import { useMock } from "@/services/http";
import { settlements, settlementsForDay } from "@/services/settlements";
import { useOutletStore } from "@/store/outlet-store";
import { colors, fonts } from "@/theme";

type Day = "today" | "yesterday";
const DAY_MS = 86_400_000;

/** Settlement — Part 3 Arah C: ringkasan cair/berikutnya, gagal di atas, lalu linimasa 5 jadwal per hari. */
export default function SettlementList() {
  const money = useMoney();
  const { scope, day: initialDay } = useLocalSearchParams<{ scope?: string; day?: string }>();
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const [day, setDay] = useState<Day>(initialDay === "yesterday" ? "yesterday" : "today");
  const focused = useIsFocused();

  useFocusEffect(useCallback(() => {
    if (scope === "all") {
      useOutletStore.getState().select(null);
      router.setParams({ scope: undefined });
    }
  }, [scope]));

  const load = useCallback(async () => {
    const now = new Date();
    const date = wibDay(new Date(day === "today" ? now.getTime() : now.getTime() - DAY_MS));
    const [items, upcoming] = await Promise.all([
      settlementsForDay(outletId, date, now),
      day === "today" ? settlements.upcoming(outletId, now) : undefined,
    ]);
    return { items, upcoming, now };
  }, [day, outletId]);
  const { value, error, retry, refresh } = useApiQuery(["settlements", "day", outletId, day], load, { enabled: focused && scope !== "all" });
  const pull = usePullRefresh(refresh);
  const { items, upcoming, now = new Date() } = value ?? {};
  const dayItems = items ?? [];
  const paid = dayItems.filter((item) => item.status === "SUCCESS");
  const failed = dayItems.filter((item) => item.status === "FAILED");
  const schedule = upcoming?.scheduleWib?.length ? upcoming.scheduleWib : DEFAULT_SCHEDULE;
  const isToday = day === "today";

  return (
    <Screen {...pull} title="Settlement" headerRight={<BalanceToggle />} back={() => (router.canGoBack() ? router.back() : router.replace("/home"))} contentStyle={{ gap: 12 }}>
      <View style={{ flexDirection: "row" }}><OutletChip /></View>
      <Segmented<Day> value={day} onChange={setDay} label="Hari"
        options={[{ value: "today", label: "Hari ini" }, { value: "yesterday", label: "Kemarin" }]} />
      {useMock ? <Notice tone="info" icon="info">Demo settlement QRIS</Notice> : null}

      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
        : !items ? <ActivityIndicator style={{ marginTop: 24 }} />
        : (
          <View>
            <View style={styles.summary}>
              <View style={{ flex: 1 }}>
                <AppText variant="small" color={colors.muted}>{isToday ? "Sudah cair hari ini" : "Cair kemarin"}</AppText>
                <AppText style={styles.big} numberOfLines={1} adjustsFontSizeToFit>{money(paid.reduce((sum, item) => sum + item.netAmount, 0))}</AppText>
                <AppText variant="caption" color={colors.muted}>{`${paid.length} settlement berhasil`}</AppText>
              </View>
              {isToday && upcoming ? (
                <View style={[styles.next, { flex: 1 }]}>
                  <AppText variant="small" color={colors.muted}>{`Berikutnya ${nextRunLabel(upcoming.nextSettlementAt, now)}`}</AppText>
                  <AppText style={styles.big} numberOfLines={1} adjustsFontSizeToFit>{money(upcoming.pendingNet)}</AppText>
                  <AppText variant="caption" color={colors.muted}>{`${upcoming.pendingCount} transaksi menunggu`}</AppText>
                </View>
              ) : null}
            </View>

            {failed.map((item) => (
              <Pressable key={item.id} onPress={() => router.push({ pathname: "/settlements/[id]", params: { id: item.id } })}
                accessibilityRole="button" style={({ pressed }) => [styles.failRow, pressed && { backgroundColor: colors.surface }]}>
                <View style={styles.failDot} />
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>
                    {`Gagal cair · ${item.outlet?.name ?? "Outlet"} ${dot(timeWib(item.periodEnd))}`}
                  </AppText>
                  <AppText variant="caption" color={colors.danger}>
                    {`${money(item.netAmount)} · ikut jadwal berikutnya setelah rekening diperbaiki`}
                  </AppText>
                </View>
                <AppText variant="small" style={{ fontFamily: fonts.bold }} color={colors.link}>Lihat</AppText>
              </Pressable>
            ))}

            <SectionBand />
            <AppText style={styles.section}>Jadwal settlement</AppText>
            <AppText variant="caption" color={colors.muted} style={{ marginBottom: 12 }}>
              Pembayaran berhasil dicairkan 5× sehari ke rekening outlet.
            </AppText>
            <SettlementTimeline items={dayItems} schedule={schedule} upcoming={upcoming} isToday={isToday} now={now} allOutlets={!outletId} />
            {!dayItems.length && !isToday ? (
              <AppText variant="small" color={colors.muted}>Belum ada pencairan kemarin.</AppText>
            ) : null}
          </View>
        )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: "row", gap: 16, paddingVertical: 4 },
  next: { borderLeftWidth: 1, borderLeftColor: colors.divider, paddingLeft: 16 },
  big: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 30 },
  failRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, marginTop: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider },
  failDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger },
  section: { fontFamily: fonts.extrabold, fontSize: 16, paddingTop: 16 },
});
