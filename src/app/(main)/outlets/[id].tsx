import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { MapMiniIllustration } from "@/components/detail-illustrations";
import { AppText, Button, EmptyState, Icon, Screen, Segmented } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, timeWib } from "@/lib/format";
import { outlets, type OutletHistory } from "@/services/outlets";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutletStore } from "@/store/outlet-store";
import { colors, fonts, radius } from "@/theme";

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

type Tab = "ringkasan" | "data" | "kasir" | "riwayat";

/** Detail outlet: identitas + status, tab Ringkasan / Data / Kasir / Riwayat; Nonaktifkan di bawah Ringkasan. */
export default function OutletDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const focused = useIsFocused();
  const revision = useOutletStore((state) => state.revision);
  const [tab, setTab] = useState<Tab>("ringkasan");
  const load = useCallback(() => focused && revision === useOutletStore.getState().revision
    ? outlets.detail(id) : Promise.resolve(undefined), [focused, id, revision]);
  const { value: outlet, error, retry } = usePaymentRequest(load);
  const loadLatest = useCallback(() => focused && revision === useOutletStore.getState().revision
    ? outlets.history(id, 1) : Promise.resolve(undefined), [focused, id, revision]);
  const { value: latest } = usePaymentRequest(loadLatest);
  const edit = (action: string) => router.push({ pathname: "/outlets/form", params: { id, action } });
  const back = () => (router.canGoBack() ? router.back() : router.replace("/outlets"));

  if (error) return <Screen title="Detail outlet" back={back}><EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /></Screen>;
  if (!outlet) return <Screen title="Detail outlet" back={back}><ActivityIndicator /></Screen>;
  const active = outlet.status === "ACTIVE";
  const account = outlet.settlementAccount;
  const accountBad = !account || account.status !== "ACTIVE";
  const lastChange = latest?.data[0];

  return (
    <Screen title="Detail outlet" back={back} contentStyle={{ gap: 0 }}>
      <View style={styles.title}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <AppText style={{ flex: 1, fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 30 }}>{`${outlet.name}${outlet.isPrimary ? " · Utama" : ""}`}</AppText>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={active ? colors.success : colors.muted}>{active ? "Aktif" : "Nonaktif"}</AppText>
        </View>
        <AppText variant="small" color={colors.muted}>
          {active ? `Kode outlet ${outlet.code}` : `Kode outlet ${outlet.code} · QRIS statis tetap menerima pembayaran`}
        </AppText>
      </View>

      <Segmented<Tab> value={tab} onChange={setTab} style={{ marginTop: 14 }}
        options={[{ value: "ringkasan", label: "Ringkasan" }, { value: "data", label: "Data" }, { value: "kasir", label: "Kasir" }, { value: "riwayat", label: "Riwayat" }]} />

      {tab === "ringkasan" ? (
        <View style={{ gap: 12, marginTop: 16 }}>
          <View style={styles.card}>
            <Line label="Rekening pencairan"
              value={account ? `${account.accountNumberMasked} · ${account.holderName}` : "Belum ada rekening"}
              danger={accountBad}
              hint={account && accountBad ? "Rekening tidak aktif — settlement akan gagal" : undefined}
              action={!suspended ? "Ganti" : undefined} onAction={() => edit("CHANGE_ACCOUNT")} />
            <Line label="QRIS statis" value={`NMID ${outlet.nmid ?? "—"}`} action="Lihat QR" last
              onAction={() => router.push({ pathname: "/qris", params: { outletId: id } })} />
          </View>

          <View style={styles.card}>
            <View style={styles.map}><MapMiniIllustration height={120} /></View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 10 }}>
              <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>{`Lokasi · ${outlet.location ? "Tersimpan di peta" : "Belum dipilih"}`}</AppText>
              {!suspended ? <ActionLink label="Ubah" onPress={() => edit("UPDATE")} /> : null}
            </View>
            <AppText style={[styles.value, { paddingBottom: 8 }]}>{`${outlet.address}${outlet.cityName ? `, ${outlet.cityName}` : ""}`}</AppText>
          </View>

          <Pressable accessibilityRole="button" onPress={() => setTab("riwayat")} style={[styles.card, styles.activity]}>
            <Icon name="clock" size={20} color={colors.tealDeep} />
            <View style={{ flex: 1 }}>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>Aktivitas terakhir</AppText>
              <AppText variant="caption" color={colors.muted}>
                {lastChange ? `${sentence(lastChange)} · ${dateLong(lastChange.createdAt, "Asia/Jakarta")} ${timeWib(lastChange.createdAt).replace(":", ".")}` : "Belum ada perubahan."}
              </AppText>
            </View>
            <Icon name="chev" size={16} color={colors.muted} />
          </Pressable>

          {!suspended ? (
            <Pressable accessibilityRole="button" style={styles.toggle} onPress={() => edit(active ? "DEACTIVATE" : "ACTIVATE")} testID="btn-outlet-toggle">
              <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={active ? colors.danger : colors.tealDeep}>
                {active ? "Nonaktifkan outlet" : "Aktifkan outlet"}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {tab === "data" ? (
        <View>
          <Head title="Data outlet" action={!suspended ? "Ubah" : undefined} onAction={() => edit("UPDATE")} />
          <Line label="Nama di QRIS" value={outlet.displayNameQris} />
          <Line label="Alamat" value={`${outlet.address}${outlet.cityName ? `, ${outlet.cityName}` : ""}`} />
          <Line label="Titik lokasi" value={outlet.location ? "Tersimpan di peta" : "Belum dipilih"} />
          <Line label="Kode outlet" value={outlet.code} />
        </View>
      ) : null}

      {tab === "kasir" ? (
        <View>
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
        </View>
      ) : null}

      {tab === "riwayat" ? (
        <View>
          <Head title="Riwayat perubahan" />
          <OutletHistoryList id={id} />
        </View>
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

function Line({ label, value, hint, danger, action, onAction, last }: {
  label: string; value: string; hint?: string; danger?: boolean; action?: string; onAction?: () => void; last?: boolean;
}) {
  return (
    <View style={[styles.line, last && { borderBottomWidth: 0 }]}>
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
  title: { paddingTop: 4, gap: 4 },
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, paddingHorizontal: 16 },
  map: { marginTop: 12, borderRadius: radius.md, overflow: "hidden" },
  activity: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 10 },
  head: { flexDirection: "row", alignItems: "center", paddingTop: 16, paddingBottom: 2, minHeight: 44 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
  value: { fontFamily: fonts.semibold, fontSize: 15 },
  history: { gap: 2, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  toggle: { alignSelf: "center", minHeight: 44, justifyContent: "center", paddingHorizontal: 12, marginTop: 20 },
});
