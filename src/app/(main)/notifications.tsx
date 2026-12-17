import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, View } from "react-native";

import { AppText, Button, EmptyState, Icon, PagedFooter, Screen, type IconName } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { errorMessage } from "@/lib/errors";
import { dateLong, timeHM, wibDay } from "@/lib/format";
import { notifications, notificationTarget, type AppNotification, type NotificationType } from "@/services/notifications";
import { colors, fonts } from "@/theme";

const ICON: Record<NotificationType, IconName> = {
  APPLICATION_SUBMITTED: "file",
  APPLICATION_IN_REVIEW: "clock",
  APPLICATION_NEED_REVISION: "edit",
  APPLICATION_APPROVED: "check",
  APPLICATION_REJECTED: "alert",
  PAYMENT_RECEIVED: "qr",
  LOW_STOCK: "box",
  SETTLEMENT_SUCCESS: "wallet",
  OUTLET_CHANGED: "store",
};

const when = (iso: string) => (wibDay(new Date(iso)) === wibDay(new Date()) ? timeHM(iso) : dateLong(iso));

/** Pusat notifikasi — prototype `M.notif` (NOTIF-04). */
export default function Notifications() {
  const [busy, setBusy] = useState(false);
  const load = useCallback((page: number) => notifications.list({ page }), []);
  const list = usePagedList(load, (item: AppNotification) => item.id);
  const unread = list.items.filter((item) => !item.read).length;

  const markRead = (id: string) =>
    list.setItems((items) => items.map((item) => (item.id === id ? { ...item, read: true } : item)));

  const open = async (item: AppNotification) => {
    if (!item.read) {
      markRead(item.id);
      // Badge sync is best-effort; navigation should not wait on it.
      notifications.read(item.id).catch(() => undefined);
    }
    router.push(notificationTarget(item));
  };

  const readAll = async () => {
    setBusy(true);
    try {
      await notifications.readAll();
      list.setItems((items) => items.map((item) => ({ ...item, read: true })));
    } catch (error) {
      Alert.alert("Gagal menandai notifikasi", errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      title="Notifikasi"
      scroll={false}
      back={() => (router.canGoBack() ? router.back() : router.replace("/home"))}
      contentStyle={{ paddingBottom: 0 }}
    >
      {unread ? (
        <Button title={`Tandai semua dibaca (${unread})`} variant="link" loading={busy} onPress={readAll} style={{ alignSelf: "flex-end" }} />
      ) : null}
      <FlatList
        data={list.items}
        keyExtractor={(item) => item.id}
        refreshing={false}
        onRefresh={list.refresh}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => void open(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.read ? "" : "Belum dibaca. "}${item.title}`}
            style={({ pressed }) => [styles.row, !item.read && styles.unread, pressed && { opacity: 0.8 }]}
          >
            <View style={styles.av}>
              <Icon name={ICON[item.type] ?? "bell"} size={18} color={colors.tealDark} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText style={{ fontFamily: item.read ? fonts.semibold : fonts.bold, fontSize: 14 }}>{item.title}</AppText>
              {item.body ? <AppText variant="caption" color={colors.muted}>{item.body}</AppText> : null}
            </View>
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <AppText variant="caption" color={colors.muted}>{when(item.createdAt)}</AppText>
              {!item.read ? <View style={styles.dot} /> : null}
            </View>
          </Pressable>
        )}
        ListEmptyComponent={!list.loading && !list.error ? <EmptyState icon="bell" title="Belum ada notifikasi" /> : undefined}
        ListFooterComponent={
          <PagedFooter loading={list.loading} error={list.error} hasNext={list.hasNext} onRetry={list.retry} onMore={list.loadMore} />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 12, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: colors.divider, borderRadius: 8 },
  unread: { backgroundColor: colors.tealSoft },
  av: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.borderSoft },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.orange },
});
