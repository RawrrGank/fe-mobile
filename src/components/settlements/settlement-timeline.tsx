import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { AppText } from "@/components/ui";
import { timeWib, wibDay } from "@/lib/format";
import type { SettlementUpcoming } from "@/services/settlements";
import { colors, fonts } from "@/theme";
import type { Settlement } from "@/types";

export const DEFAULT_SCHEDULE = ["08:00", "11:00", "14:00", "17:00", "20:00"] as const;

/** "14:00" → "14.00" (Indonesian time notation used across the app). */
export const dot = (hhmm: string) => hhmm.replace(":", ".");
const tail = (masked?: string | null) => (masked ? `••${masked.replace(/\D/g, "").slice(-4)}` : "rekening —");
const openDetail = (id: string) => router.push({ pathname: "/settlements/[id]", params: { id } });

type SlotKind = "done" | "next" | "later";

/**
 * Linimasa jadwal settlement (Part 3 Arah C): five WIB slots for one day. Past slots list each outlet's result,
 * the next slot (today only) lists what is waiting per outlet, later slots say "Belum berjalan".
 */
export function SettlementTimeline({ items, schedule, upcoming, isToday, now, allOutlets }: {
  items: Settlement[];
  schedule: readonly string[];
  upcoming?: SettlementUpcoming;
  isToday: boolean;
  now: Date;
  allOutlets: boolean;
}) {
  const money = useMoney();
  // Setelah jadwal terakhir, pencairan berikutnya jatuh besok: semua jadwal hari ini sudah berjalan.
  const nextSlot = isToday && upcoming && wibDay(new Date(upcoming.nextSettlementAt)) === wibDay(now) ? timeWib(upcoming.nextSettlementAt) : undefined;
  const nextIndex = nextSlot ? schedule.indexOf(nextSlot) : -1;

  return (
    <View>
      {schedule.map((slot, index) => {
        const list = items.filter((item) => timeWib(item.periodEnd) === slot);
        const kind: SlotKind = !isToday || nextIndex === -1 || index < nextIndex ? "done" : index === nextIndex ? "next" : "later";
        const failed = list.some((item) => item.status === "FAILED");
        const paid = list.filter((item) => item.status === "SUCCESS").reduce((sum, item) => sum + item.netAmount, 0);
        const waiting = kind === "next" ? (upcoming?.byOutlet ?? []).filter((entry) => entry.pendingCount > 0) : [];
        const last = index === schedule.length - 1;

        let summary = "";
        if (kind === "done") summary = !list.length ? "Tidak ada transaksi" : paid ? `${money(paid)} cair` : "Gagal cair";
        else if (kind === "next") summary = upcoming?.pendingCount ? `${money(upcoming.pendingNet)} menunggu` : "Belum ada transaksi";
        else summary = "Belum berjalan";

        return (
          <View key={slot} style={styles.slot}>
            <View style={styles.rail}>
              <View style={[styles.node, nodeStyle(kind, failed, list.length > 0)]} />
              {!last ? <View style={styles.line} /> : null}
            </View>
            <View style={[styles.body, last && { paddingBottom: 4 }]}>
              <View style={styles.head}>
                <AppText style={styles.time} color={kind === "later" ? colors.muted : colors.ink}>
                  {`${dot(slot)} WIB${kind === "next" ? " · Berikutnya" : ""}`}
                </AppText>
                <AppText variant="small" color={kind === "done" && list.length ? (paid ? colors.ink : colors.danger) : colors.muted}
                  style={kind === "done" && list.length ? { fontFamily: fonts.bold } : undefined}>{summary}</AppText>
              </View>

              {kind === "done" ? list.map((item) => (
                <Pressable key={item.id} onPress={() => openDetail(item.id)} accessibilityRole="button"
                  accessibilityLabel={`${item.outlet?.name ?? "Outlet"}, ${money(item.netAmount)}, ${item.status === "SUCCESS" ? "berhasil" : "gagal"}`}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
                  <View style={{ flex: 1 }}>
                    <AppText style={styles.rowTitle} numberOfLines={1}>{allOutlets ? item.outlet?.name ?? "Outlet" : `${item.transactionCount} transaksi`}</AppText>
                    <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                      {allOutlets ? `${item.transactionCount} transaksi · ke ${tail(item.accountNumberMasked)}` : `ke ${tail(item.accountNumberMasked)}`}
                    </AppText>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <AppText style={styles.amount} color={item.status === "FAILED" ? colors.danger : colors.ink}>{money(item.netAmount)}</AppText>
                    <AppText variant="caption" style={{ fontFamily: fonts.semibold }} color={item.status === "FAILED" ? colors.danger : colors.success}>
                      {item.status === "FAILED" ? "Gagal" : "Berhasil"}
                    </AppText>
                  </View>
                </Pressable>
              )) : null}

              {kind === "next" ? waiting.map((entry) => {
                const problem = entry.account ? entry.account.status !== "ACTIVE" : true;
                return (
                  <View key={entry.outlet.id} style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <AppText style={styles.rowTitle} numberOfLines={1}>{allOutlets ? entry.outlet.name : `${entry.pendingCount} transaksi`}</AppText>
                      <AppText variant="caption" color={problem ? colors.danger : colors.muted} numberOfLines={1}
                        style={problem ? { fontFamily: fonts.semibold } : undefined}>
                        {problem ? "Perlu tindakan · rekening bermasalah"
                          : allOutlets ? `${entry.pendingCount} transaksi · ke ${tail(entry.account?.accountNumberMasked)}` : `ke ${tail(entry.account?.accountNumberMasked)}`}
                      </AppText>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <AppText style={styles.amount}>{money(entry.pendingNet)}</AppText>
                      {problem ? (
                        <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={`Ganti rekening ${entry.outlet.name}`}
                          onPress={() => router.push({ pathname: "/outlets/form", params: { id: entry.outlet.id, action: "CHANGE_ACCOUNT" } })}>
                          <AppText variant="caption" style={{ fontFamily: fonts.bold }} color={colors.link}>Ganti rekening</AppText>
                        </Pressable>
                      ) : <AppText variant="caption" color={colors.muted}>Menunggu</AppText>}
                    </View>
                  </View>
                );
              }) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function nodeStyle(kind: SlotKind, failed: boolean, hasItems: boolean) {
  if (kind === "next") return { backgroundColor: colors.lime, borderColor: colors.tealDeep };
  if (kind === "later") return { backgroundColor: colors.white, borderColor: colors.borderStrong };
  if (failed) return { backgroundColor: colors.danger, borderColor: colors.danger };
  return hasItems ? { backgroundColor: colors.tealDeep, borderColor: colors.tealDeep } : { backgroundColor: colors.white, borderColor: colors.tealDeep };
}

const styles = StyleSheet.create({
  slot: { flexDirection: "row", gap: 12 },
  rail: { width: 16, alignItems: "center" },
  node: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, marginTop: 4 },
  line: { flex: 1, width: 2, backgroundColor: colors.divider, marginVertical: 2 },
  body: { flex: 1, paddingBottom: 18 },
  // Membungkus ke baris berikutnya agar nominal tidak terpotong pada huruf besar.
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: 8 },
  time: { fontFamily: fonts.extrabold, fontSize: 15 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowTitle: { fontFamily: fonts.bold, fontSize: 14 },
  amount: { fontFamily: fonts.bold, fontSize: 14 },
});
