import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { SectionBand } from "@/components/pos/sales/controls";
import { AppText, Button, EmptyState, Screen } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, timeWib } from "@/lib/format";
import { outlets, type OutletHistory } from "@/services/outlets";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { colors, fonts } from "@/theme";

const fieldLabels: Record<string, string> = {
  name: "nama", displayNameQris: "nama QRIS", address: "alamat", cityCode: "kota",
  status: "status", settlementAccount: "rekening", location: "titik lokasi", reason: "alasan",
};

const masked = (value: unknown) =>
  value && typeof value === "object" && "accountNumberMasked" in value ? String(value.accountNumberMasked) : "—";

/** One change as a sentence, e.g. "Rekening diganti ••7710 → ••4821". */
function sentence(item: OutletHistory) {
  switch (item.changeType) {
    case "CREATE": return "Outlet ditambahkan";
    case "ACTIVATE": return "Outlet diaktifkan";
    case "DEACTIVATE": return "Outlet dinonaktifkan";
    case "CHANGE_ACCOUNT": return `Rekening diganti ${masked(item.before?.settlementAccount)} → ${masked(item.after?.settlementAccount)}`;
    default: {
      const fields = Object.keys(item.after ?? {}).filter((key) => key !== "source").map((key) => fieldLabels[key] ?? key);
      return fields.length ? `Data outlet diubah: ${fields.join(", ")}` : "Data outlet diubah";
    }
  }
}

/** Detail outlet (Part 3): rekening + QRIS di atas, data outlet dengan Ubah, kasir, riwayat berupa kalimat, Nonaktifkan paling bawah. */
export default function OutletDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const focused = useIsFocused();
  const revision = useOutletStore((state) => state.revision);
  const load = useCallback(() => focused && revision === useOutletStore.getState().revision
    ? outlets.detail(id) : Promise.resolve(undefined), [focused, id, revision]);
  const { value: outlet, error, retry } = usePaymentRequest(load);
  const edit = (action: string) => router.push({ pathname: "/outlets/form", params: { id, action } });
  const back = () => (router.canGoBack() ? router.back() : router.replace("/outlets"));

  if (error) return <Screen title="Detail outlet" back={back}><EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /></Screen>;
  if (!outlet) return <Screen title="Detail outlet" back={back}><ActivityIndicator /></Screen>;
  const active = outlet.status === "ACTIVE";

  return (
    <Screen title="Detail outlet" back={back} contentStyle={{ gap: 0 }}>
      <View style={{ paddingTop: 4, paddingBottom: 8, gap: 2 }}>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 20 }}>{`${outlet.name}${outlet.isPrimary ? " · Utama" : ""}`}</AppText>
        <AppText variant="small" style={{ fontFamily: fonts.semibold }} color={active ? colors.success : colors.muted}>
          {active ? "Aktif" : "Nonaktif · QRIS statis tetap menerima pembayaran"}
        </AppText>
      </View>

      <Line label="Rekening pencairan"
        value={outlet.settlementAccount ? `${outlet.settlementAccount.accountNumberMasked} · ${outlet.settlementAccount.holderName}` : "Belum ada rekening"}
        danger={!outlet.settlementAccount || outlet.settlementAccount.status !== "ACTIVE"}
        hint={outlet.settlementAccount && outlet.settlementAccount.status !== "ACTIVE" ? "Rekening tidak aktif — settlement akan gagal" : undefined}
        action={!suspended ? "Ganti" : undefined} onAction={() => edit("CHANGE_ACCOUNT")} />
      <Line label="QRIS statis" value={`NMID ${outlet.nmid ?? "—"}`} action="Lihat"
        onAction={() => router.push({ pathname: "/qris", params: { outletId: id } })} />

      <SectionBand />
      <Head title="Data outlet" action={!suspended ? "Ubah" : undefined} onAction={() => edit("UPDATE")} />
      <Line label="Nama di QRIS" value={outlet.displayNameQris} />
      <Line label="Alamat" value={`${outlet.address}${outlet.cityName ? `, ${outlet.cityName}` : ""}`} />
      <Line label="Titik lokasi" value={outlet.location ? "Tersimpan di peta" : "Belum dipilih"} />
      <Line label="Kode outlet" value={outlet.code} />

      <SectionBand />
      <Head title={`Kasir · ${outlet.cashiers.length}`} />
      {outlet.cashiers.length ? outlet.cashiers.map((cashier) => (
        <View key={cashier.id} style={styles.line}>
          <View style={{ flex: 1 }}>
            <AppText style={styles.value}>{cashier.name}</AppText>
            <AppText variant="caption" color={colors.muted}>{cashier.username}</AppText>
          </View>
          <AppText variant="small" color={cashier.active ? colors.success : colors.muted}>{cashier.active ? "Aktif" : "Nonaktif"}</AppText>
        </View>
      )) : <AppText variant="small" color={colors.muted} style={{ paddingVertical: 8 }}>Belum ada kasir di outlet ini.</AppText>}

      <SectionBand />
      <Head title="Riwayat perubahan" />
      <OutletHistoryList id={id} />

      {!suspended ? (
        <Pressable accessibilityRole="button" style={styles.toggle} onPress={() => edit(active ? "DEACTIVATE" : "ACTIVATE")} testID="btn-outlet-toggle">
          <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={active ? colors.danger : colors.tealDeep}>
            {active ? "Nonaktifkan outlet" : "Aktifkan outlet"}
          </AppText>
        </Pressable>
      ) : null}
    </Screen>
  );
}

function Head({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.head}>
      <AppText style={{ flex: 1, fontFamily: fonts.extrabold, fontSize: 16 }}>{title}</AppText>
      {action ? <ActionLink label={action} onPress={onAction} /> : null}
    </View>
  );
}

function Line({ label, value, hint, danger, action, onAction }: {
  label: string; value: string; hint?: string; danger?: boolean; action?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.line}>
      <View style={{ flex: 1, gap: 1 }}>
        <AppText variant="caption" color={colors.muted}>{label}</AppText>
        <AppText style={styles.value}>{value}</AppText>
        {hint ? <AppText variant="caption" style={{ fontFamily: fonts.semibold }} color={danger ? colors.danger : colors.muted}>{hint}</AppText> : null}
      </View>
      {action ? <ActionLink label={action} onPress={onAction} /> : null}
    </View>
  );
}

function ActionLink({ label, onPress }: { label: string; onPress?: () => void }): ReactNode {
  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress} style={{ minHeight: 44, justifyContent: "center", paddingLeft: 8 }}>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.tealDeep}>{label}</AppText>
    </Pressable>
  );
}

function OutletHistoryList({ id }: { id: string }) {
  const load = useCallback((page: number) => outlets.history(id, page), [id]);
  const { items, error, loading, retry, hasNext, loadMore } = usePagedList(load, (item) => item.id);
  return <>
    {items.map((item) => (
      <View key={item.id} style={styles.history}>
        <AppText style={{ fontFamily: fonts.semibold, fontSize: 14 }}>{sentence(item)}</AppText>
        <AppText variant="caption" color={colors.muted}>
          {`${item.otpVerifiedAt ? item.actorName : `Admin wondr · ${item.actorName}`} · ${dateLong(item.createdAt, "Asia/Jakarta")} ${timeWib(item.createdAt).replace(":", ".")}${item.otpVerifiedAt ? " · OTP" : ""}`}
        </AppText>
      </View>
    ))}
    {loading ? <ActivityIndicator /> : null}
    {!loading && !error && !items.length ? <AppText variant="small" color={colors.muted} style={{ paddingVertical: 8 }}>Belum ada perubahan.</AppText> : null}
    {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
    {hasNext && !loading && !error ? <Button title="Muat lebih banyak" variant="link" onPress={loadMore} /> : null}
  </>;
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", paddingTop: 16, paddingBottom: 2, minHeight: 44 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
  value: { fontFamily: fonts.semibold, fontSize: 15 },
  history: { gap: 2, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  toggle: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12, marginTop: 20 },
});
