import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, View } from "react-native";

import { useNotificationWrites } from "@/hooks/use-mutations";
import { AppText, Button, EmptyState, Icon, PagedFooter, Screen, Segmented } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { errorMessage } from "@/lib/errors";
import { dateLong, timeWib, wibDay } from "@/lib/format";
import { notifications, notificationTarget, type AppNotification, type NotificationType } from "@/services/notifications";
import { colors, fonts } from "@/theme";

type Tab = "payments" | "others";
type Row = { kind: "head"; key: string; label: string } | { kind: "item"; key: string; item: AppNotification };

/** Types that ask the owner to act; their unread dot is amber instead of teal. */
const NEEDS_ACTION: readonly NotificationType[] = ["APPLICATION_NEED_REVISION", "APPLICATION_REJECTED", "LOW_STOCK", "SETTLEMENT_FAILED", "PAYMENT_NEEDS_REVIEW"];
const tabOf = (item: AppNotification): Tab => (item.type === "PAYMENT_RECEIVED" || item.type === "PAYMENT_NEEDS_REVIEW" ? "payments" : "others");

function dayLabel(day: string, today: string) {
  const yesterday = wibDay(new Date(Date.parse(`${today}T00:00:00+07:00`) - 24 * 60 * 60 * 1000));
  if (day === today) return "Hari ini";
  if (day === yesterday) return "Kemarin";
  return dateLong(`${day}T12:00:00+07:00`, "Asia/Jakarta");
}

/** Pusat notifikasi (NOTIF-04), Part 7B Arah C: tab Pembayaran | Lainnya, grouped by WIB day. */
export default function Notifications() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const requested = params.tab === "payments" || params.tab === "others" ? params.tab : undefined;
  const [tab, setTab] = useState<Tab | undefined>(requested);
  const [busy, setBusy] = useState(false);
  const load = useCallback((page: number) => notifications.list({ page }), []);
  const list = usePagedList(["notifications"], load, (item: AppNotification) => item.id);
  const pull = usePullRefresh(list.refresh);

  // Counts cover the pages loaded so far (the API has no per-type unread total).
  const unread = useMemo(() => {
    const count = { payments: 0, others: 0 };
    for (const item of list.items) if (!item.read) count[tabOf(item)] += 1;
    return count;
  }, [list.items]);

  // Without a requested tab, open where the news is: Lainnya when something there is unread, so it is not missed.
  useEffect(() => {
    if (tab || list.loading) return;
    const timer = setTimeout(() => setTab(unread.others > 0 || unread.payments === 0 ? "others" : "payments"), 0);
    return () => clearTimeout(timer);
  }, [tab, list.loading, unread]);

  const writes = useNotificationWrites();
  const active: Tab = tab ?? "others";
  const today = wibDay(new Date());
  const rows = useMemo<Row[]>(() => {
    const result: Row[] = [];
    let last = "";
    for (const item of list.items) {
      if (tabOf(item) !== active) continue;
      const day = wibDay(new Date(item.createdAt));
      if (day !== last) {
        result.push({ kind: "head", key: `head-${day}`, label: dayLabel(day, today) });
        last = day;
      }
      result.push({ kind: "item", key: item.id, item });
    }
    return result;
  }, [list.items, active, today]);

  const markRead = (ids: string[]) =>
    list.updateItems((item) => (ids.includes(item.id) ? { ...item, read: true } : item));

  const open = (item: AppNotification) => {
    if (!item.read) {
      markRead([item.id]);
      // Badge sync is best-effort; navigation should not wait on it.
      writes.read(item.id).catch(() => undefined);
    }
    const target = notificationTarget(item);
    if (target) router.push(target);
    else Alert.alert("Detail tidak tersedia", "Notifikasi ini tidak memiliki tautan detail yang bisa dibuka.");
  };

  // "Tandai semua dibaca" covers the open tab only. When every unread item is in this tab, one read-all call is enough.
  const readTab = async () => {
    const ids = list.items.filter((item) => !item.read && tabOf(item) === active).map((item) => item.id);
    const other = active === "payments" ? unread.others : unread.payments;
    setBusy(true);
    try {
      if (other === 0) await writes.readAll();
      else await Promise.all(ids.map((id) => writes.read(id)));
      markRead(ids);
    } catch (error) {
      Alert.alert("Gagal menandai notifikasi", errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const count = unread[active];

  return (
    <Screen
      title="Notifikasi"
      scroll={false}
      back={() => (router.canGoBack() ? router.back() : router.replace("/home"))}
      headerRight={
        <Pressable onPress={() => router.push("/payment-voice")} style={styles.iconBtn} hitSlop={6}
          accessibilityRole="button" accessibilityLabel="Pengaturan notifikasi pembayaran" testID="btn-notification-settings">
          <Icon name="settings" size={22} color={colors.ink} />
        </Pressable>
      }
      contentStyle={{ paddingBottom: 0 }}
    >
      <Segmented
        label="Jenis notifikasi"
        value={active}
        onChange={setTab}
        options={[
          { value: "payments", label: unread.payments ? `Pembayaran · ${unread.payments}` : "Pembayaran", testID: "tab-notif-payments" },
          { value: "others", label: unread.others ? `Lainnya · ${unread.others}` : "Lainnya", testID: "tab-notif-others" },
        ]}
      />
      {count ? (
        <View style={styles.bar}>
          <AppText variant="small" color={colors.muted}>{`${count} belum dibaca`}</AppText>
          <Button title="Tandai semua dibaca" variant="link" loading={busy} onPress={() => void readTab()} />
        </View>
      ) : null}
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        refreshing={pull.refreshing}
        onRefresh={pull.onRefresh}
        renderItem={({ item: row }) => row.kind === "head" ? (
          <AppText variant="caption" color={colors.muted} style={styles.day}>{row.label}</AppText>
        ) : (
          <NotificationRow item={row.item} onPress={() => open(row.item)} />
        )}
        ListEmptyComponent={!list.loading && !list.error ? (
          <EmptyState icon="bell" title={active === "payments" ? "Belum ada notifikasi pembayaran" : "Belum ada kabar lain"} />
        ) : undefined}
        ListFooterComponent={
          <PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />
        }
      />
    </Screen>
  );
}

function NotificationRow({ item, onPress }: { item: AppNotification; onPress: () => void }) {
  const action = NEEDS_ACTION.includes(item.type);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.read ? "" : action ? "Perlu tindakan, belum dibaca. " : "Belum dibaca. "}${item.title}`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.dot, !item.read && { backgroundColor: action ? colors.warning : colors.tealDark }]} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText style={{ fontFamily: item.read ? fonts.medium : fonts.bold, fontSize: 14 }}>{item.title}</AppText>
        {item.body ? <AppText variant="caption" color={colors.muted}>{item.body}</AppText> : null}
      </View>
      <AppText variant="caption" color={colors.muted}>{timeWib(item.createdAt)}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: -4 },
  day: { paddingTop: 14, paddingBottom: 4 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: "transparent" },
});
