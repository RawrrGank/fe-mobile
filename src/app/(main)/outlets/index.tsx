import { router } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { AppText, Button, EmptyState, Icon, Screen } from "@/components/ui";
import { useOutlets } from "@/hooks/use-outlets";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { colors, fonts } from "@/theme";

const MAX_OUTLETS = 10;

/** Outlet (Part 3): satu baris datar per outlet — nama · Utama, alamat singkat, status netral, rekening. */
export default function OutletsScreen() {
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const { value, error, retry, refresh } = useOutlets();
  const pull = usePullRefresh(refresh);
  const full = (value?.length ?? 0) >= MAX_OUTLETS;
  return (
    <Screen {...pull} title="Outlet" back contentStyle={{ gap: 0 }}>
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
      {!value && !error ? <ActivityIndicator /> : null}
      {value?.length === 0 ? <EmptyState title="Outlet utama belum tersedia. Hubungi dukungan merchant." /> : null}
      {value?.map((outlet) => {
        const active = outlet.status === "ACTIVE";
        return (
          <Pressable key={outlet.id} accessibilityRole="button" testID={`outlet-${outlet.code}`}
            onPress={() => router.push({ pathname: "/outlets/[id]", params: { id: outlet.id } })}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText style={styles.name} color={active ? colors.ink : colors.muted} numberOfLines={1}>
                {`${outlet.name}${outlet.isPrimary ? " · Utama" : ""}`}
              </AppText>
              <AppText variant="caption" color={colors.muted} numberOfLines={1}>{outlet.address}</AppText>
              <AppText variant="caption" color={colors.muted} numberOfLines={1}>
                {`${outlet.settlementAccount ? `Rekening ${outlet.settlementAccount.accountNumberMasked}` : "Rekening belum ada"} · ${outlet.cashierCount} kasir`}
              </AppText>
            </View>
            {/* Nonaktif is a normal state (BC-50), so it stays neutral, not error red. */}
            <AppText variant="small" style={{ fontFamily: fonts.semibold }} color={active ? colors.success : colors.muted}>
              {active ? "Aktif" : "Nonaktif"}
            </AppText>
            <Icon name="chev" size={18} color={colors.ink} />
          </Pressable>
        );
      })}
      {value?.length && !suspended ? (
        <Pressable accessibilityRole="button" disabled={full} onPress={() => router.push("/outlets/form")}
          style={({ pressed }) => [styles.add, pressed && { backgroundColor: colors.surface }]} testID="btn-outlet-add">
          <Icon name="plus" size={20} color={full ? colors.disabledText : colors.tealDeep} />
          <AppText style={styles.name} color={full ? colors.disabledText : colors.tealDeep}>
            {full ? `Maksimal ${MAX_OUTLETS} outlet` : `Tambah outlet (${value.length}/${MAX_OUTLETS})`}
          </AppText>
        </Pressable>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  name: { fontFamily: fonts.bold, fontSize: 15 },
  add: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56 },
});
