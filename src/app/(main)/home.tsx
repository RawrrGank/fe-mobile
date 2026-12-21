import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PaymentRow, RevenueChart, SettlementGroups, SettlementUpcomingCard } from "@/components/home";
import { AppText, BottomSheet, Button, EmptyState, FlatRow, Icon, Logo, Notice, ScheduleStepper, Segmented, SheetOption, SummaryCard } from "@/components/ui";
import { useOutlets } from "@/hooks/use-outlets";
import { useOutletStore } from "@/store/outlet-store";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, firstName, greeting, rupiah, timeWib, wibDay } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import { account, type Revenue } from "@/services/account";
import { home, type HomeData } from "@/services/home";
import { useMock } from "@/services/http";
import { settlements, type SettlementUpcoming } from "@/services/settlements";
import { setPosActive } from "@/store/pos-store";
import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";
import { useSession, withSession } from "@/store/session-store";
import { colors, fonts, radius, shadow } from "@/theme";

type Tab = "trx" | "set";
type Sheet = null | "outlet" | "setinfo";

/** Beranda — prototype `M.home`. */
export default function Home() {
  const user = useSession((s) => s.user);
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const businessName = useMerchantStatus((state) => state.businessName);
  const [tab, setTab] = useState<Tab>("trx");
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const setOutletId = useOutletStore((state) => state.select);
  const { value: outletList, error: outletError, retry: retryOutlets } = useOutlets();
  const [hide, setHide] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [today, setToday] = useState(() => new Date());
  const [snapshot, setSnapshot] = useState<{ outletId: string | null; data: HomeData }>();
  const [bar, setBar] = useState<number | null>(null);
  const [homeError, setHomeError] = useState<{ outletId: string | null; message: string }>();
  const [revenueResult, setRevenue] = useState<{ outletId: string | null; value?: Revenue; error?: string }>();
  const revenue = revenueResult?.outletId === outletId ? revenueResult : undefined;
  const current = snapshot?.outletId === outletId ? snapshot.data : undefined;
  const requestId = useRef(0);
  const load = useCallback(() => {
    const id = ++requestId.current;
    const now = new Date();
    setToday(now);
    setHomeError(undefined);
    account.revenue(outletId).then((value) => {
      if (id === requestId.current) setRevenue({ outletId, value });
    }).catch((error: unknown) => {
      if (id === requestId.current) setRevenue({ outletId, error: errorMessage(error) });
    });
    const result = useMock ? home.load(outletId) : withSession((token) => home.load(outletId, token));
    return result.then((data) => {
      if (id === requestId.current) {
        setSnapshot({ outletId, data });
        setPosActive(data.posActive);
      }
    }).catch((error: Error) => {
      // Kegagalan ditampilkan per bagian dengan "Coba lagi", bukan dialog (T-17, Part 1).
      if (id === requestId.current) setHomeError({ outletId, message: error.message });
    }).finally(() => {
      if (id === requestId.current) setRefreshing(false);
    });
  }, [outletId]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  const payments = current?.payments ?? [];
  const loadSettlements = useCallback(async () => {
    if (tab !== "set") return;
    const [recent, successful] = await Promise.all([
      settlements.list({ outletId, size: 6, now: today }),
      settlements.list({ outletId, size: 20, status: "SUCCESS", now: today }),
    ]);
    const first = successful.data[0];
    const latest = first ? successful.data.filter((item) => item.periodEnd === first.periodEnd) : [];
    const last = first && {
      ...first,
      netAmount: latest.reduce((sum, item) => sum + item.netAmount, 0),
      transactionCount: latest.reduce((sum, item) => sum + item.transactionCount, 0),
    };
    return { items: recent.data, last };
  }, [tab, outletId, today]);
  const { value: history, error: settlementError, retry: retrySettlements } = usePaymentRequest(loadSettlements);
  // Jadwal berikutnya dipakai di kartu Transaksi hari ini, jadi dimuat di kedua tab.
  const loadUpcoming = useCallback(() => settlements.upcoming(outletId, today), [outletId, today]);
  const { value: upcoming, error: upcomingError, retry: retryUpcoming } = usePaymentRequest(loadUpcoming);
  const todayTotal = revenue?.value?.todayTotal;
  const todayCount = revenue?.value?.todayCount ?? revenue?.value?.daily?.find((day) => day.date === wibDay(today))?.count;
  const last = history?.last;
  const nextToday = upcoming ? wibDay(new Date(upcoming.nextSettlementAt)) === wibDay(today) : false;
  const nextTime = upcoming && nextToday ? timeWib(upcoming.nextSettlementAt) : undefined;
  const nextLabel = upcoming ? `${timeWib(upcoming.nextSettlementAt)} WIB` : "";
  const outletName = outletId ? outletList?.find((item) => item.id === outletId)?.name ?? "Outlet terpilih" : "Semua outlet";
  const outletInactive = !!outletId && outletList?.find((item) => item.id === outletId)?.status === "INACTIVE";
  const loadFailed = homeError?.outletId === outletId ? homeError.message : undefined;
  const unread = current?.unread ?? 0;
  const posOff = current?.posActive === false;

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
        <Pressable style={styles.pill} onPress={() => setSheet("outlet")} accessibilityRole="button" accessibilityLabel={`Outlet: ${outletName}`} testID="btn-outlet">
          <Icon name="store" size={16} />
          <AppText variant="small" weight="semibold" numberOfLines={1} style={{ maxWidth: 140 }}>
            {outletName}
          </AppText>
          <Icon name="down" size={16} />
        </Pressable>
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

        {businessName ? <AppText variant="caption">{businessName}</AppText> : null}
        {suspended ? <Notice tone="warn">{suspendedMessage}</Notice> : null}
        <Segmented<Tab> value={tab} onChange={setTab} options={[{ value: "trx", label: "Transaksi" }, { value: "set", label: "Settlement" }]} />

        {tab === "trx" ? (
          <>
            {/* Kartu Transaksi hari ini: atas tosca, bawah putih berisi baris datar */}
            <SummaryCard
              top={
                <>
                  <View style={styles.outletLine}>
                    <Icon name="store" size={15} />
                    <AppText variant="caption" weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{outletName}</AppText>
                    {outletInactive ? <AppText variant="caption" color={colors.muted}>· Nonaktif</AppText> : null}
                  </View>
                  <AppText variant="caption">Transaksi hari ini</AppText>
                  <View style={styles.amtRow}>
                    <AppText style={styles.amt}>{hide ? "Rp••••••" : todayTotal === undefined ? "—" : rupiah(todayTotal)}</AppText>
                    {eye}
                  </View>
                  <AppText variant="caption">
                    {todayCount === undefined ? dateLong(today, "Asia/Jakarta") : `Ada ${todayCount} transaksi berhasil di tanggal ${dateLong(today, "Asia/Jakarta")}`}
                  </AppText>
                </>
              }
              bottom={
                <View style={styles.hcRows}>
                  {revenue?.error ? (
                    <FlatRow dot={colors.danger} title="Transaksi hari ini gagal dimuat" link="Coba lagi" onPress={() => { setRefreshing(false); void load(); }} testID="btn-retry-today" />
                  ) : null}
                  <FlatRow icon="qr" title="Terima Pembayaran"
                    subtitle={suspended ? "Tidak tersedia saat akun ditangguhkan" : "Ketik nominal · QR berlaku 15 menit"}
                    chevron disabled={suspended}
                    onPress={() => router.push({ pathname: "/qris", params: { mode: "amount" } })} testID="row-terima-pembayaran" />
                  <FlatRow icon="clock" title={upcoming ? `Settlement berikutnya · ${nextLabel}` : "Settlement berikutnya"}
                    subtitle={upcoming ? (upcoming.pendingNet > 0 ? (hide ? "Rp••••••" : `± ${rupiah(upcoming.pendingNet)}`) : "Tidak ada dana yang menunggu") : upcomingError ? "Belum bisa dimuat" : "Memuat jadwal…"}
                    chevron bottomBorder={false} onPress={() => setTab("set")} testID="row-settlement-berikutnya" />
                </View>
              }
            />

            {/* Kasir (POS) — baris datar, tampil selama modul nonaktif */}
            {posOff && !suspended ? (
              <View style={styles.posRow}>
                <FlatRow icon="store" title="Kasir (POS)" subtitle="Buat QR dari katalog produk dan pantau stok." link="Aktifkan"
                  bottomBorder={false} onPress={() => router.push("/pos")} testID="card-pos-promo" />
              </View>
            ) : current?.posActive ? (
              // HOME-02: pintasan POS setelah modul aktif.
              <View style={styles.shortcuts}>
                {([
                  ["grid", "Kasir", "/kasir"],
                  ["box", "Produk", "/pos/products"],
                  ["chart", "Laporan", "/pos/reports"],
                  ["list", "Menu POS", "/pos"],
                ] as const).filter(([, , href]) => !suspended || href !== "/kasir").map(([icon, label, href]) => (
                  <Pressable key={label} style={styles.shortcut} onPress={() => router.push(href)} accessibilityRole="button" testID={`shortcut-${label}`}>
                    <Icon name={icon} size={20} color={colors.tealDark} />
                    <AppText variant="caption" weight="semibold">{label}</AppText>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <RevenueChart daily={revenue?.value?.daily} hide={hide} error={revenue?.error} picked={bar} onPick={setBar} onRetry={() => void load()} />

            <View>
              <View style={styles.sectionHead}>
                <AppText variant="h2" style={{ flex: 1 }}>Transaksi terakhir</AppText>
                <Pressable onPress={() => router.push("/transactions")} hitSlop={8} style={styles.linkBtn} accessibilityRole="button" accessibilityLabel="Lihat semua transaksi" testID="link-all-transactions">
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Lihat semua</AppText>
                </Pressable>
              </View>
              {payments.length ? (
                payments.slice(0, 5).map((p) => (
                  <Pressable key={p.id} accessibilityRole="button"
                    onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: p.id } })}>
                    <PaymentRow payment={p} fallbackTitle={useMock ? "QR Dinamis" : undefined} />
                  </Pressable>
                ))
              ) : loadFailed ? (
                <EmptyState title="Transaksi terakhir gagal dimuat" subtitle={loadFailed} action={<Button title="Coba lagi" onPress={() => void load()} />} />
              ) : (
                <EmptyState title={current ? "Belum ada transaksi" : "Data transaksi belum tersedia"} />
              )}
            </View>
          </>
        ) : (
          <>
            {/* Settlement berikutnya + stepper jadwal */}
            <View style={{ gap: 4 }}>
              <View style={styles.sth}>
                <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>{upcoming ? `Settlement berikutnya · ${nextLabel}` : "Settlement berikutnya"}</AppText>
                <Pressable disabled={!upcoming} onPress={() => setSheet("setinfo")} style={styles.iconBtnSm} accessibilityRole="button" accessibilityLabel="Info jadwal settlement">
                  <Icon name="info" size={22} color={colors.orange} />
                </Pressable>
              </View>
              {upcoming ? (
                <>
                  <AppText style={styles.amt}>{upcoming.pendingNet > 0 ? (hide ? "Rp••••••" : `± ${rupiah(upcoming.pendingNet)}`) : "Rp0"}</AppText>
                  <AppText variant="caption" color={colors.muted}>
                    {upcoming.pendingCount > 0 ? `Estimasi dari ${upcoming.pendingCount} transaksi · ${destination(upcoming, !outletId)}` : "Tidak ada dana yang menunggu."}
                  </AppText>
                  <View style={{ paddingTop: 10 }}><ScheduleStepper times={upcoming.scheduleWib} nextTime={nextTime} /></View>
                </>
              ) : upcomingError ? (
                <EmptyState title={upcomingError} action={<Button title="Coba lagi" onPress={retryUpcoming} />} />
              ) : <ActivityIndicator />}
            </View>

            <SummaryCard
              top={
                <>
                  {useMock ? <AppText variant="caption" weight="bold">Demo settlement</AppText> : null}
                  <AppText variant="caption">Total settlement terakhir</AppText>
                  <View style={styles.amtRow}>
                    <AppText style={styles.amt}>{last ? (hide ? "Rp••••••" : rupiah(last.netAmount)) : history ? "Rp0" : "—"}</AppText>
                    {eye}
                  </View>
                </>
              }
              bottom={
                <View style={styles.hcRows}>
                  <View style={{ paddingTop: 12 }}>
                    <AppText variant="caption" color={colors.muted}>
                      {last ? (
                        <>
                          Dari <AppText style={styles.b12}>{last.transactionCount} transaksi</AppText> di tanggal{" "}
                          <AppText style={styles.b12}>{dateLong(last.createdAt, "Asia/Jakarta")}</AppText>
                        </>
                      ) : (
                        history ? "Belum ada settlement berhasil" : settlementError ? "Gagal memuat settlement" : "Memuat settlement…"
                      )}
                    </AppText>
                  </View>
                  <FlatRow title="Lihat Semua Settlement" chevron bottomBorder={false} onPress={() => router.push("/settlements")} testID="row-all-settlements" />
                </View>
              }
            />

            {settlementError ? <EmptyState title={settlementError} action={<Button title="Coba lagi" onPress={retrySettlements} />} />
              : !history ? <ActivityIndicator /> : null}
            {history ? <AppText variant="h2">Settlement terakhir</AppText> : null}
            {history ? <SettlementGroups items={history.items.slice(0, 6)}
              onPress={(item) => router.push({ pathname: "/settlements/[id]", params: { id: item.id } })} />
              : null}
          </>
        )}

        {/* ruang di bawah daftar agar tombol QRIS mengambang tidak menutup isi (T-17) */}
        <View style={{ height: 112 }} />
      </ScrollView>
      {/* .fab */}
      <Pressable style={styles.fab} onPress={() => router.push("/qris")} accessibilityRole="button" accessibilityLabel="QRIS" testID="fab-qris">
        <Icon name="qr" size={20} color={colors.white} />
        <AppText style={{ color: colors.white, fontFamily: fonts.bold, fontSize: 16 }}>QRIS</AppText>
      </Pressable>

      {/* outlet sheet */}
      <BottomSheet visible={sheet === "outlet"} onClose={() => setSheet(null)} title="Pilih outlet">
        <View>
          <AppText variant="caption" color={colors.muted} style={{ paddingBottom: 4 }}>Berlaku juga di Mutasi, Settlement, Transaksi POS, dan Laporan.</AppText>
          {outletError ? <EmptyState title={outletError} action={<Button title="Coba lagi" onPress={retryOutlets} />} /> : null}
          {!outletList && !outletError ? <ActivityIndicator /> : null}
          {[{ id: null, name: "Semua outlet", status: "ACTIVE" }, ...(outletList ?? [])].map((x) => (
            <SheetOption
              key={x.id ?? "all"}
              label={x.name + (x.status === "INACTIVE" ? " (Nonaktif)" : "")}
              selected={x.id === outletId}
              onPress={() => {
                setOutletId(x.id);
                setBar(null);
                setSheet(null);
              }}
            />
          ))}
          <Button title="Kelola outlet" variant="link" style={{ marginTop: 8 }} onPress={() => { setSheet(null); router.push("/outlets"); }} testID="link-manage-outlets" />
        </View>
      </BottomSheet>

      {/* settlement schedule sheet */}
      {upcoming ? <BottomSheet visible={sheet === "setinfo"} onClose={() => setSheet(null)} title="Jadwal settlement">
        <SettlementUpcomingCard upcoming={upcoming} fetchedAt={today} allOutlets={!outletId} />
        <ScheduleStepper times={upcoming.scheduleWib} nextTime={nextTime} />
        <View style={styles.kvs}>
          <KV k="Estimasi MDR" v={rupiah(upcoming.pendingMdr)} last />
        </View>
        <Button title="Mengerti" onPress={() => setSheet(null)} />
      </BottomSheet> : null}
    </SafeAreaView>
  );
}

/** Rekening tujuan ringkas untuk satu outlet, atau gabungan saat Semua outlet. */
function destination(upcoming: SettlementUpcoming, all: boolean) {
  const masked = (account: SettlementUpcoming["account"]) => {
    const lastFour = account?.accountNumberMasked.match(/\d{4}$/)?.[0];
    return lastFour ? `BNI ••${lastFour}` : "rekening belum terhubung";
  };
  if (!all) return `ke ${masked(upcoming.account)}`;
  const accounts = [...new Set((upcoming.byOutlet ?? []).filter((row) => row.pendingCount > 0).map((row) => masked(row.account)))];
  return accounts.length ? `ke ${accounts.join(" dan ")}` : "ke rekening outlet";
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
  amtRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34 },
  amt: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  eye: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  outletLine: { flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 6 },
  hcRows: { paddingHorizontal: 16 },
  posRow: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider, paddingHorizontal: 0 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  linkBtn: { minHeight: 44, justifyContent: "center" },
  shortcuts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  shortcut: { flexGrow: 1, flexBasis: "22%", minHeight: 64, alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 14, backgroundColor: colors.surface },
  b12: { fontFamily: fonts.bold, fontSize: 12 },
  sth: { flexDirection: "row", alignItems: "center", gap: 2 },
  kvs: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 },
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
