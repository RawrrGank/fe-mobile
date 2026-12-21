import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { OutletChip, SectionBand } from "@/components/pos/sales/controls";
import { DEFAULT_SCHEDULE, dot, SettlementTimeline } from "@/components/settlements";
import { AppText, Button, EmptyState, Notice, Screen, Segmented } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { rupiah, timeWib, wibDay } from "@/lib/format";
import { useMock } from "@/services/http";
import { settlements, type SettlementUpcoming } from "@/services/settlements";
import { useOutletStore } from "@/store/outlet-store";
import type { Settlement } from "@/types";
import { colors, fonts } from "@/theme";

type Day = "today" | "yesterday";
const DAY_MS = 86_400_000;
// The list endpoint has no date filter yet; one large page covers two days of 5 slots × up to 10 outlets.
const PAGE = 100;

/** Settlement — Part 3 Arah C: ringkasan cair/berikutnya, gagal di atas, lalu linimasa 5 jadwal per hari. */
export default function SettlementList() {
  const { scope } = useLocalSearchParams<{ scope?: string }>();
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const [day, setDay] = useState<Day>("today");
  const [items, setItems] = useState<Settlement[]>();
  const [upcoming, setUpcoming] = useState<SettlementUpcoming>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loadedAt, setLoadedAt] = useState<number>();

  useFocusEffect(useCallback(() => {
    if (scope === "all") {
      useOutletStore.getState().select(null);
      router.setParams({ scope: undefined });
    }
  }, [scope]));

  useFocusEffect(useCallback(() => {
    let alive = true;
    const now = new Date();
    setError("");
    Promise.all([settlements.list({ outletId, page: 1, size: PAGE, now }), settlements.upcoming(outletId, now)])
      .then(([page, next]) => {
        if (!alive) return;
        setItems(page.data);
        setUpcoming(next);
        setLoadedAt(now.getTime());
      })
      .catch((failure: unknown) => alive && setError(errorMessage(failure)));
    return () => { alive = false; };
    // `attempt` re-runs the load after "Coba lagi".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outletId, attempt]));

  // Days are relative to when the data was loaded, so render stays pure.
  const base = loadedAt ?? 0;
  const target = wibDay(new Date(day === "today" ? base : base - DAY_MS));
  const dayItems = (items ?? []).filter((item) => wibDay(new Date(item.periodEnd)) === target);
  const paid = dayItems.filter((item) => item.status === "SUCCESS");
  const failed = dayItems.filter((item) => item.status === "FAILED");
  const schedule = upcoming?.scheduleWib?.length ? upcoming.scheduleWib : DEFAULT_SCHEDULE;
  const isToday = day === "today";

  return (
    <Screen title="Settlement" back={() => (router.canGoBack() ? router.back() : router.replace("/home"))} contentStyle={{ gap: 12 }}>
      <View style={{ flexDirection: "row" }}><OutletChip /></View>
      <Segmented<Day> value={day} onChange={setDay} label="Hari"
        options={[{ value: "today", label: "Hari ini" }, { value: "yesterday", label: "Kemarin" }]} />
      {useMock ? <Notice tone="info" icon="info">Demo settlement QRIS</Notice> : null}

      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={() => setAttempt((n) => n + 1)} />} />
        : !items ? <ActivityIndicator style={{ marginTop: 24 }} />
        : (
          <View>
            <View style={styles.summary}>
              <View style={{ flex: 1 }}>
                <AppText variant="small" color={colors.muted}>{isToday ? "Sudah cair hari ini" : "Cair kemarin"}</AppText>
                <AppText style={styles.big}>{rupiah(paid.reduce((sum, item) => sum + item.netAmount, 0))}</AppText>
                <AppText variant="caption" color={colors.muted}>{`${paid.length} settlement berhasil`}</AppText>
              </View>
              {isToday && upcoming ? (
                <View style={[styles.next, { flex: 1 }]}>
                  <AppText variant="small" color={colors.muted}>{`Berikutnya ${dot(timeWib(upcoming.nextSettlementAt))} WIB`}</AppText>
                  <AppText style={styles.big}>{rupiah(upcoming.pendingNet)}</AppText>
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
                    {`${rupiah(item.netAmount)} · ${isToday ? "ikut jadwal berikutnya setelah rekening diperbaiki" : "cek rekening outlet"}`}
                  </AppText>
                </View>
                <AppText variant="small" style={{ fontFamily: fonts.bold }} color={colors.tealDeep}>Lihat</AppText>
              </Pressable>
            ))}

            <SectionBand />
            <AppText style={styles.section}>Jadwal settlement</AppText>
            <AppText variant="caption" color={colors.muted} style={{ marginBottom: 12 }}>
              Pembayaran berhasil dicairkan 5× sehari ke rekening outlet.
            </AppText>
            <SettlementTimeline items={dayItems} schedule={schedule} upcoming={upcoming} isToday={isToday} allOutlets={!outletId} />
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
