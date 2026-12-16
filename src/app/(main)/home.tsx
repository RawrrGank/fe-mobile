import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PaymentRow, RevenueChart, SettlementGroups } from "@/components/home";
import { AppText, BottomSheet, Button, EmptyState, Icon, Logo, Notice, SheetOption } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, firstName, greeting, rupiah, timeWib, wibDay } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import { account, type Revenue } from "@/services/account";
import { home, type HomeData } from "@/services/home";
import { useMock } from "@/services/http";
import { settlements } from "@/services/settlements";
import { setPosActive } from "@/store/pos-store";
import { useSession, withSession } from "@/store/session-store";
import { colors, fonts, radius, shadow } from "@/theme";

type Tab = "trx" | "set";
type Sheet = null | "outlet" | "setinfo";

/** Beranda — prototype `M.home`. */
export default function Home() {
  const user = useSession((s) => s.user);
  const [tab, setTab] = useState<Tab>("trx");
  const [outletId, setOutletId] = useState<string>("all");
  const [hide, setHide] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [today, setToday] = useState(() => new Date());
  const [snapshot, setSnapshot] = useState<HomeData>();
  const [revenue, setRevenue] = useState<{ value?: Revenue; error?: string }>({});
  const requestId = useRef(0);
  const load = useCallback(() => {
    const id = ++requestId.current;
    const now = new Date();
    setToday(now);
    account.revenue().then((value) => {
      if (id === requestId.current) setRevenue({ value });
    }).catch((error: unknown) => {
      if (id === requestId.current) setRevenue({ error: errorMessage(error) });
    });
    const result = useMock ? home.load(now) : withSession((token) => home.load(now, token));
    return result.then((data) => {
      if (id === requestId.current) {
        setSnapshot(data);
        setPosActive(data.posActive);
      }
    }).catch((error: Error) => {
      if (id === requestId.current) Alert.alert("Gagal memuat beranda", error.message);
    }).finally(() => {
      if (id === requestId.current) setRefreshing(false);
    });
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  const payments = useMemo(
    () => snapshot?.payments.filter((p) => outletId === "all" || p.outletId === outletId) ?? [],
    [snapshot, outletId],
  );
  const loadSettlements = useCallback(async () => {
    if (tab !== "set") return;
    const [recent, successful, upcoming] = await Promise.all([
      settlements.list({ outletId, size: 6, now: today }),
      settlements.list({ outletId, size: 1, status: "SUCCESS", now: today }),
      settlements.upcoming(outletId, today),
    ]);
    return { items: recent.data, last: successful.data[0], upcoming };
  }, [tab, outletId, today]);
  const { value: history, error: settlementError, retry: retrySettlements } = usePaymentRequest(loadSettlements);
  const todayOk = payments.filter((p) => p.status === "SUCCESS" && wibDay(new Date(p.paidAt ?? p.createdAt)) === wibDay(today));
  const todayTotal = todayOk.reduce((sum, p) => sum + p.amount, 0);
  const last = history?.last;
  const upcoming = history?.upcoming;
  const nextTime = upcoming ? timeWib(upcoming.nextSettlementAt) : "";
  const nextDay = upcoming ? wibDay(new Date(upcoming.nextSettlementAt)) : "";
  const todayWib = wibDay(today);
  const currentTime = timeWib(today.toISOString());
  const next = upcoming && nextDay !== todayWib
    ? `${dateLong(upcoming.nextSettlementAt, "Asia/Jakarta")} · ${nextTime}`
    : nextTime;
  const [merchantName, setMerchantName] = useState("");
  useFocusEffect(useCallback(() => {
    if (useMock) return;
    let active = true;
    void account.merchant().then((merchant) => {
      if (active) setMerchantName(merchant.businessName);
    }).catch(() => {});
    return () => { active = false; };
  }, []));
  const outletName = useMock
    ? (outletId === "all" ? "Semua outlet" : snapshot?.outlets.find((x) => x.id === outletId)?.name ?? "")
    : merchantName;
  const unread = snapshot?.unread ?? 0;
  const posOff = snapshot?.posActive === false;

  const eye = (
    <Pressable onPress={() => setHide((h) => !h)} hitSlop={10} style={styles.eye} accessibilityRole="button" accessibilityLabel={hide ? "Tampilkan nominal" : "Sembunyikan nominal"}>
      <Icon name={hide ? "eyeoff" : "eye"} size={18} />
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* .mtop */}
      <View style={styles.top}>
        <Logo />
        {useMock ? <Pressable style={styles.pill} onPress={() => setSheet("outlet")} accessibilityRole="button" accessibilityLabel={`Outlet: ${outletName}`} testID="btn-outlet">
          <Icon name="store" size={16} />
          <AppText variant="small" weight="semibold" numberOfLines={1} style={{ maxWidth: 140 }}>
            {outletName}
          </AppText>
          <Icon name="down" size={16} />
        </Pressable> : null}
      </View>
      {/* .greet */}
      <View style={styles.greet}>
        <AppText style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 17 }} numberOfLines={1}>
          Hai, {firstName(user?.fullName)}! Selamat {greeting(today)}
        </AppText>
        <Pressable style={styles.iconBtn} onPress={() => router.push("/notifications")} accessibilityRole="button" accessibilityLabel={`Notifikasi, ${unread} belum dibaca`} testID="btn-notifications">
          <Icon name="bell" size={22} />
          {unread ? (
            <View style={styles.dot}>
              <AppText style={styles.dotText}>{unread > 9 ? "9+" : unread}</AppText>
            </View>
          ) : null}
        </Pressable>
        <Pressable style={styles.iconBtn} onPress={() => router.push("/account")} accessibilityRole="button" accessibilityLabel="Akun" testID="btn-account">
          <Icon name="user" size={22} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
          setRefreshing(true);
          void load();
        }} tintColor={colors.tealDark} />}
        showsVerticalScrollIndicator={false}
      >

        {/* .seg */}
        <View style={styles.seg} accessibilityRole="tablist">
          {(
            [
              ["trx", "Transaksi"],
              ["set", "Settlement"],
            ] as const
          ).map(([k, label]) => (
            <Pressable key={k} onPress={() => setTab(k)} style={[styles.segBtn, tab === k && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
              <AppText style={{ fontFamily: tab === k ? fonts.bold : fonts.regular, fontSize: 14 }} color={tab === k ? colors.ink : colors.muted}>
                {label}
              </AppText>
            </Pressable>
          ))}
        </View>

        {tab === "trx" ? (
          <>
            {/* .hc */}
            <View style={styles.hc}>
              <View style={styles.hcTop}>
                <View style={styles.hcOutlet}>
                  <Icon name="store" size={16} />
                  <AppText style={{ fontFamily: fonts.semibold, fontSize: 13 }} numberOfLines={1}>
                    {outletName}
                  </AppText>
                </View>
                <AppText variant="caption">Transaksi hari ini</AppText>
                <View style={styles.amtRow}>
                  <AppText style={styles.amt}>{hide ? "Rp••••••" : !useMock && !snapshot ? "—" : rupiah(todayTotal)}</AppText>
                  {eye}
                </View>
              </View>
              <View style={styles.hcBot}>
                <AppText variant="caption" color={colors.muted}>
                  {useMock || snapshot ? `Ada ${todayOk.length} transaksi berhasil di tanggal ${dateLong(today, "Asia/Jakarta")}` : "Data transaksi belum tersedia"}
                </AppText>
                <Button title="Lihat Semua Transaksi" variant="outline" size="sm" onPress={() => router.push("/transactions")} />
              </View>
            </View>

            {/* .promo — shown while Kasir (POS) is off */}
            {posOff ? (
              <Pressable style={styles.promo} onPress={() => router.push("/pos")} accessibilityRole="button" testID="card-pos-promo">
                <View style={styles.promoIcon}>
                  <Icon name="grid" size={20} color={colors.link} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }}>Kasir (POS)</AppText>
                  <AppText variant="caption" color={colors.muted}>
                    Buat QR dari katalog produk dan pantau stok.
                  </AppText>
                </View>
                <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>
                  Aktifkan
                </AppText>
              </Pressable>
            ) : snapshot?.posActive ? (
              // HOME-02: pintasan POS setelah modul aktif.
              <View style={styles.shortcuts}>
                {([
                  ["grid", "Kasir", "/kasir"],
                  ["box", "Produk", "/pos/products"],
                  ["chart", "Laporan", "/pos/reports"],
                  ["list", "Menu POS", "/pos"],
                ] as const).map(([icon, label, href]) => (
                  <Pressable key={label} style={styles.shortcut} onPress={() => router.push(href)} accessibilityRole="button" testID={`shortcut-${label}`}>
                    <View style={styles.promoIcon}><Icon name={icon} size={20} color={colors.tealDark} /></View>
                    <AppText variant="caption" weight="semibold">{label}</AppText>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <RevenueChart daily={revenue.value?.daily} hide={hide} error={revenue.error} />

            <View>
              <AppText variant="h2">Transaksi terakhir</AppText>
              {payments.length ? (
                payments.slice(0, 5).map((p) => (
                  <Pressable key={p.id} accessibilityRole="button"
                    onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: p.id } })}>
                    <PaymentRow payment={p} fallbackTitle={useMock ? "QR Dinamis" : undefined} />
                  </Pressable>
                ))
              ) : (
                <EmptyState title={snapshot ? "Belum ada transaksi" : "Data transaksi belum tersedia"} />
              )}
            </View>
          </>
        ) : (
          <>
            {/* .stc */}
            <View style={styles.stc}>
              <View style={styles.stcCircle} pointerEvents="none" />
              {useMock ? <Pressable style={styles.stcOutlet} onPress={() => setSheet("outlet")} accessibilityRole="button">
                <AppText style={{ fontFamily: fonts.bold, fontSize: 17 }} numberOfLines={1}>
                  {outletName}
                </AppText>
                <Icon name="down" size={20} />
              </Pressable> : null}
              {useMock ? <AppText variant="caption" weight="bold">Demo settlement</AppText> : null}
              <AppText variant="caption">Total settlement terakhir</AppText>
              <View style={styles.amtRow}>
                <AppText style={styles.amt}>{last ? (hide ? "Rp••••••" : rupiah(last.netAmount)) : history ? "Rp0" : "—"}</AppText>
                {eye}
              </View>
              <View style={styles.stcBot}>
                <AppText variant="caption">
                  {last ? (
                    <>
                      Dari <AppText style={styles.b12}>{last.transactionCount} transaksi</AppText> di tanggal{" "}
                      <AppText style={styles.b12}>{dateLong(last.createdAt, "Asia/Jakarta")}</AppText>
                    </>
                  ) : (
                    history ? "Belum ada settlement berhasil" : settlementError ? "Gagal memuat settlement" : "Memuat settlement…"
                  )}
                </AppText>
                <Button title="Lihat Semua Settlement" variant="outline" size="sm"
                  onPress={() => router.push({ pathname: "/settlements", params: { outletId } })} />
              </View>
            </View>

            {settlementError ? <EmptyState title={settlementError} action={<Button title="Coba lagi" onPress={retrySettlements} />} />
              : !history ? <ActivityIndicator /> : null}
            {history ? <View style={styles.sth}>
              <AppText variant="h2">Settlement terakhir</AppText>
              <Pressable disabled={!history} onPress={() => setSheet("setinfo")} style={styles.iconBtnSm} accessibilityRole="button" accessibilityLabel="Info jadwal settlement">
                <Icon name="info" size={22} color={colors.orange} />
              </Pressable>
            </View> : null}
            {history ? <SettlementGroups items={history.items.slice(0, 6)}
              onPress={(item) => router.push({ pathname: "/settlements/[id]", params: { id: item.id, outletId } })} />
              : null}
          </>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* .fab */}
      <Pressable style={styles.fab} onPress={() => router.push("/qris")} accessibilityRole="button" accessibilityLabel="QRIS" testID="fab-qris">
        <Icon name="qr" size={20} color={colors.white} />
        <AppText style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 16 }}>QRIS</AppText>
      </Pressable>

      {/* outlet sheet */}
      <BottomSheet visible={sheet === "outlet"} onClose={() => setSheet(null)} title="Pilih outlet">
        <View>
          {[{ id: "all", name: "Semua outlet" }, ...(snapshot?.outlets ?? [])].map((x) => (
            <SheetOption
              key={x.id}
              label={x.name}
              selected={x.id === outletId}
              onPress={() => {
                setOutletId(x.id);
                setSheet(null);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      {/* settlement schedule sheet */}
      {upcoming ? <BottomSheet visible={sheet === "setinfo"} onClose={() => setSheet(null)} title="Jadwal settlement">
        <Notice tone="info" icon="info">
          {upcoming.account
            ? `Rekening pencairan BNI wondr (simulasi) ${upcoming.account.accountNumberMasked} · ${upcoming.account.status === "ACTIVE" ? "Aktif" : "Nonaktif"}`
            : "Rekening pencairan belum terhubung."}
        </Notice>
        <View style={styles.slots}>
          {upcoming.scheduleWib.map((w) => {
            const isNext = nextTime === w;
            const past = !isNext && w <= currentTime;
            return (
              <View key={w} style={[styles.slot, isNext && { backgroundColor: colors.lime }]}>
                {past ? <Icon name="check" size={12} color={colors.success} /> : null}
                <AppText style={{ fontFamily: fonts.bold, fontSize: 11 }} color={past ? colors.success : isNext ? colors.ink : colors.muted}>
                  {w}
                </AppText>
              </View>
            );
          })}
        </View>
        <View style={styles.kvs}>
          <KV k="Menunggu settlement" v={`${rupiah(upcoming.pendingNet)} · ${upcoming.pendingCount} trx`} />
          <KV k="Settlement berikutnya" v={`${next} WIB`} />
          <KV k="Estimasi MDR" v={rupiah(upcoming.pendingMdr)} last />
        </View>
        <Button title="Mengerti" onPress={() => setSheet(null)} />
      </BottomSheet> : null}
    </SafeAreaView>
  );
}

function KV({ k, v, last }: { k: string; v: string; last?: boolean }) {
  return (
    <View style={[styles.kv, last && { borderBottomWidth: 0 }]}>
      <AppText style={{ fontSize: 13 }} color={colors.muted}>
        {k}
      </AppText>
      <AppText style={{ fontSize: 13, fontFamily: fonts.semibold, flexShrink: 1, textAlign: "right" }}>{v}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 6 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    maxWidth: 200,
  },
  greet: { flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 8, paddingTop: 4 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  iconBtnSm: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  dot: {
    position: "absolute",
    top: 5,
    right: 4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  dotText: { color: colors.white, fontFamily: fonts.bold, fontSize: 10, lineHeight: 12 },
  body: { padding: 16, gap: 14 },
  seg: { flexDirection: "row", padding: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderSoft },
  segBtn: { flex: 1, height: 38, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.lime },
  hc: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, overflow: "hidden" },
  hcTop: { backgroundColor: colors.teal, paddingVertical: 14, paddingHorizontal: 16, gap: 2 },
  hcOutlet: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  hcBot: { paddingTop: 12, paddingBottom: 14, paddingHorizontal: 16, gap: 10 },
  amtRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34 },
  amt: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  eye: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  promo: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.promoBg,
    borderWidth: 1,
    borderColor: colors.promoBorder,
  },
  shortcuts: { flexDirection: "row", gap: 8 },
  shortcut: { flex: 1, alignItems: "center", gap: 6, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.surface },
  promoIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  stc: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16, gap: 2, overflow: "hidden" },
  stcCircle: { position: "absolute", right: -70, top: -90, width: 210, height: 210, borderRadius: 105, borderWidth: 30, borderColor: "#E3F7F6" },
  stcOutlet: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, marginBottom: 4, alignSelf: "flex-start" },
  stcBot: { borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 10, marginHorizontal: -16, paddingTop: 12, paddingHorizontal: 16, gap: 10 },
  b12: { fontFamily: fonts.bold, fontSize: 12 },
  sth: { flexDirection: "row", alignItems: "center", gap: 2 },
  slots: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  slot: { flexDirection: "row", alignItems: "center", gap: 3, height: 26, paddingHorizontal: 9, borderRadius: 999, backgroundColor: colors.surface },
  kvs: { borderWidth: 1, borderColor: "#E3EBEA", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
  fab: {
    position: "absolute",
    alignSelf: "center",
    bottom: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 52,
    paddingHorizontal: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.dark,
    ...shadow.floating,
  },
});
