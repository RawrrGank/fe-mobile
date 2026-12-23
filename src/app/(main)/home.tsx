import { router, useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PendingQrRow } from "@/components/payments/pending-qr-row";
import { PaymentRow, RevenueChart, SettlementList, SettlementUpcomingCard } from "@/components/home";
import { AppText, BottomSheet, Button, EmptyState, FlatRow, Icon, Logo, Notice, QrisFab, ScheduleStepper, Segmented, SheetOption, SummaryCard } from "@/components/ui";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { useApiQuery } from "@/hooks/use-api-query";
import { dateLong, firstName, greeting, rupiah, timeWib, wibDay } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import { account } from "@/services/account";
import { queryKeys } from "@/lib/query-client";
import { home } from "@/services/home";
import { useMock } from "@/services/http";
import { settlements, type SettlementUpcoming } from "@/services/settlements";
import { setPosActive } from "@/store/pos-store";
import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";
import { useAuthStore, withSession } from "@/store/session-store";
import { colors, fonts, radius } from "@/theme";

type Tab = "trx" | "set";
type Sheet = null | "outlet" | "setinfo";

/** Beranda — prototype `M.home`. */
export default function Home() {
  const user = useAuthStore((s) => s.user);
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const [tab, setTab] = useState<Tab>("trx");
  const {
    outletId, selectOutlet, outlet, outletName, outlets: outletList, error: outletError, retry: retryOutlets,
  } = useOutletFilter();
  const onlyOutlet = outletList?.length === 1 ? outletList[0] : undefined;
  const hasMultipleOutlets = (outletList?.length ?? 0) > 1;
  const displayedOutletName = onlyOutlet?.name ?? (hasMultipleOutlets || outletId ? outletName : "Outlet");
  const [hide, setHide] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [today, setToday] = useState(() => new Date());
  const [bar, setBar] = useState<number | null>(null);
  // Data server dikelola TanStack Query; kunci memuat outlet sehingga data outlet lain tidak bocor.
  const homeQuery = useQuery({
    queryKey: queryKeys.home(outletId),
    queryFn: () => (useMock ? home.load(outletId) : withSession((token) => home.load(outletId, token))),
  });
  const revenueQuery = useQuery({ queryKey: queryKeys.revenue(outletId), queryFn: () => account.revenue(outletId) });
  const revenue = { value: revenueQuery.data, error: revenueQuery.error ? errorMessage(revenueQuery.error) : undefined };
  const current = homeQuery.data;
  const homeError = homeQuery.error ? { message: homeQuery.error.message } : undefined;
  const { refetch: refetchHome } = homeQuery;
  const { refetch: refetchRevenue } = revenueQuery;
  const load = useCallback(async () => {
    setToday(new Date());
    await Promise.all([refetchHome(), refetchRevenue()]);
  }, [refetchHome, refetchRevenue]);

  useEffect(() => {
    if (current) setPosActive(current.posActive);
  }, [current]);

  // Muat ulang saat layar kembali fokus; pemuatan pertama sudah ditangani query saat mount.
  const focusedBefore = useRef(false);
  useFocusEffect(useCallback(() => {
    if (focusedBefore.current) void load();
    focusedBefore.current = true;
  }, [load]));

  const payments = current?.payments ?? [];
  const loadSettlements = useCallback(async () => {
    const [recent, successful] = await Promise.all([
      settlements.list({ outletId, size: 20, now: today }),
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
  }, [outletId, today]);
  // Riwayat hanya dimuat saat tab Settlement dibuka.
  const { value: history, error: settlementError, retry: retrySettlements } = useApiQuery(["settlements", "home", outletId, today], loadSettlements, { enabled: tab === "set" });
  // Jadwal berikutnya dipakai di kartu Transaksi hari ini, jadi dimuat di kedua tab.
  const { value: upcoming, error: upcomingError, retry: retryUpcoming } = useApiQuery(["settlements", "upcoming", outletId, today], () => settlements.upcoming(outletId, today));
  const todayTotal = revenue?.value?.todayTotal;
  const todayCount = revenue?.value?.todayCount ?? revenue?.value?.daily?.find((day) => day.date === wibDay(today))?.count;
  const last = history?.last;
  const failedRecent = history?.items.filter((item) => item.status !== "SUCCESS" && today.getTime() - new Date(item.periodEnd).getTime() <= 7 * 86400000).length ?? 0;
  const nextToday = upcoming ? wibDay(new Date(upcoming.nextSettlementAt)) === wibDay(today) : false;
  const nextTime = upcoming && nextToday ? timeWib(upcoming.nextSettlementAt) : undefined;
  const nextLabel = upcoming ? `${timeWib(upcoming.nextSettlementAt)} WIB` : "";
  const outletInactive = (onlyOutlet ?? outlet)?.status === "INACTIVE";
  // Nama outlet sudah ada di pill atas; di kartu hanya perlu saat cakupan "Semua outlet" atau outlet nonaktif.
  const showOutletLine = (hasMultipleOutlets && !outletId) || outletInactive;
  const loadFailed = homeError?.message;
  const unread = current?.unread ?? 0;
  const posOff = current?.posActive === false;

  function pickOutlet(id: string | null) {
    if (hasMultipleOutlets) {
      selectOutlet(id);
      setBar(null);
    }
    setSheet(null);
  }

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
        <Pressable style={styles.pill} onPress={() => setSheet("outlet")} accessibilityRole="button" accessibilityLabel={`Outlet: ${displayedOutletName}`} testID="btn-outlet">
          <Icon name="store" size={16} />
          <AppText variant="small" weight="semibold" numberOfLines={1} style={{ maxWidth: 140 }}>
            {displayedOutletName}
          </AppText>
          <Icon name="down" size={16} />
        </Pressable>
      </View>
      {/* .greet */}
      <View style={styles.greet}>
        <AppText weight="semibold" style={{ flex: 1, fontSize: 17 }}>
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
          void load().finally(() => setRefreshing(false));
        }} tintColor={colors.tealDark} />}
        showsVerticalScrollIndicator={false}
      >

        {suspended ? <Notice tone="warn">{suspendedMessage}</Notice> : null}
        <Segmented<Tab> value={tab} onChange={setTab} options={[{ value: "trx", label: "Transaksi" }, { value: "set", label: "Settlement" }]} />

        {tab === "trx" ? (
          <>
            {/* Kartu Transaksi hari ini: atas tosca, bawah putih berisi baris datar */}
            <SummaryCard
              top={
                <>
                  {showOutletLine ? <View style={styles.outletLine}>
                    <Icon name="store" size={15} />
                    <AppText variant="caption" weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{displayedOutletName}</AppText>
                    {outletInactive ? <AppText variant="caption" color={colors.muted}>· Nonaktif</AppText> : null}
                  </View> : null}
                  <AppText variant="caption">Transaksi hari ini</AppText>
                  <View style={styles.amtRow}>
                    <AppText style={styles.amt}>{hide ? "Rp••••••" : todayTotal === undefined ? "—" : rupiah(todayTotal)}</AppText>
                    {eye}
                  </View>
                  <AppText variant="caption">
                    {todayCount === undefined ? dateLong(today, "Asia/Jakarta") : (
                      <>
                        <AppText style={styles.b12}>{todayCount} transaksi berhasil</AppText> · {dateLong(today, "Asia/Jakarta")}
                      </>
                    )}
                  </AppText>
                </>
              }
              bottom={
                <View style={styles.hcRows}>
                  {revenue?.error ? (
                    <FlatRow dot={colors.danger} title="Transaksi hari ini gagal dimuat" link="Coba lagi" onPress={() => void load()} testID="btn-retry-today" />
                  ) : null}
                  <FlatRow icon="qr" title="Terima Pembayaran"
                    subtitle={suspended ? "Tidak tersedia saat akun ditangguhkan" : "Ketik nominal · QR berlaku 15 menit"}
                    chevron disabled={suspended}
                    onPress={() => router.push({ pathname: "/qris", params: { mode: "amount" } })} testID="row-terima-pembayaran" />
                  <FlatRow icon="qr" title="Pindai QR pelanggan" chevron disabled={suspended}
                    onPress={() => router.push("/qris-cpm")} />
                  <PendingQrRow outletId={outletId} />
                  <FlatRow icon="clock" title={upcoming ? `Settlement berikutnya · ${nextLabel}` : "Settlement berikutnya"}
                    subtitle={upcoming ? (upcoming.pendingNet > 0 ? (hide ? "Rp••••••" : `± ${rupiah(upcoming.pendingNet)}`) : "Tidak ada dana yang menunggu") : upcomingError ? "Belum bisa dimuat" : "Memuat jadwal…"}
                    chevron tone="quiet" bottomBorder={false} onPress={() => setTab("set")} testID="row-settlement-berikutnya" />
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
                  ["chart", "Laporan", "/reports?tab=sales"],
                ] as const).filter(([, , href]) => !suspended || href !== "/kasir").map(([icon, label, href]) => (
                  <Pressable key={label} style={styles.shortcut} onPress={() => router.push(href)} accessibilityRole="button" testID={`shortcut-${label}`}>
                    <Icon name={icon} size={18} color={colors.tealDark} />
                    <AppText variant="caption" weight="semibold">{label}</AppText>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View>
              <View style={styles.sectionHead}>
                <AppText variant="h2" style={{ flex: 1 }}>Transaksi terakhir</AppText>
                <Pressable onPress={() => router.push("/transactions")} hitSlop={8} style={[styles.linkBtn, styles.linkRow]} accessibilityRole="button" accessibilityLabel="Lihat semua transaksi" testID="link-all-transactions">
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Lihat semua</AppText>
                  <Icon name="chev" size={16} color={colors.tealDeep} />
                </Pressable>
              </View>
              {payments.length ? (
                payments.slice(0, 5).map((p) => (
                  <Pressable key={p.id} accessibilityRole="button"
                    onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: p.id } })}>
                    <PaymentRow payment={p} fallbackTitle={useMock ? "Terima Pembayaran" : undefined} />
                  </Pressable>
                ))
              ) : loadFailed ? (
                <EmptyState title="Transaksi terakhir gagal dimuat" subtitle={loadFailed} action={<Button title="Coba lagi" onPress={() => void load()} />} />
              ) : homeQuery.isPending ? (
                <ActivityIndicator style={styles.firstLoad} accessibilityLabel="Memuat transaksi" testID="home-loading" />
              ) : (
                <EmptyState title={current ? "Belum ada transaksi" : "Data transaksi belum tersedia"} />
              )}
            </View>

            <View style={[styles.section, styles.sectionDivided]}>
              <RevenueChart daily={revenue?.value?.daily} hide={hide} error={revenue?.error} picked={bar} onPick={setBar} onRetry={() => void load()}
                onOpenReports={() => router.push("/reports")} />
            </View>
          </>
        ) : (
          <>
            {failedRecent > 0 ? <Notice tone="err">{`${failedRecent} settlement gagal dalam 7 hari terakhir. Cek di Riwayat Settlement.`}</Notice> : null}

            {/* 1. Total settlement terakhir */}
            <SummaryCard
              variant="arc"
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
                  <View style={{ paddingVertical: 12 }}>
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
                </View>
              }
            />

            {/* 2. Dana menunggu + stepper jadwal (label "berikutnya" sudah ada di stepper) */}
            <View style={[styles.section, { gap: 4 }]}>
              {upcoming ? (
                <>
                  {upcoming.pendingNet > 0 ? <AppText variant="caption" weight="semibold" color={colors.muted}>Menunggu dicairkan</AppText> : null}
                  <View style={styles.sth}>
                    <AppText style={[styles.amtSub, { flex: 1 }, upcoming.pendingNet <= 0 && { color: colors.subtle }]}>{upcoming.pendingNet > 0 ? (hide ? "Rp••••••" : `± ${rupiah(upcoming.pendingNet)}`) : "Rp0"}</AppText>
                    <Pressable onPress={() => setSheet("setinfo")} style={styles.iconBtnSm} accessibilityRole="button" accessibilityLabel="Info jadwal settlement">
                      <Icon name="info" size={22} color={colors.orange} />
                    </Pressable>
                  </View>
                  <AppText variant="caption" color={colors.muted}>
                    {upcoming.pendingCount > 0 ? `Estimasi dari ${upcoming.pendingCount} transaksi · ${destination(upcoming, !outletId)}` : "Tidak ada dana yang menunggu."}
                  </AppText>
                  <View style={{ paddingTop: 10 }}><ScheduleStepper times={upcoming.scheduleWib} nextTime={nextTime} showNextLabel={false} /></View>
                </>
              ) : upcomingError ? (
                <EmptyState title={upcomingError} action={<Button title="Coba lagi" onPress={retryUpcoming} />} />
              ) : <ActivityIndicator />}
            </View>

            {/* 3. Riwayat Settlement */}
            <View style={[styles.section, styles.sectionDivided]}>
              <View style={styles.sectionHead}>
                <AppText variant="h2" style={{ flex: 1 }} accessibilityRole="header">Riwayat Settlement</AppText>
                <Pressable onPress={() => router.push("/settlements")} hitSlop={8} style={[styles.linkBtn, styles.linkRow]} accessibilityRole="button" accessibilityLabel="Lihat semua settlement" testID="link-all-settlements">
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.tealDeep}>Lihat semua</AppText>
                  <Icon name="chev" size={16} color={colors.tealDeep} />
                </Pressable>
              </View>
              {settlementError ? <EmptyState title={settlementError} action={<Button title="Coba lagi" onPress={retrySettlements} />} />
                : !history ? <ActivityIndicator /> : null}
              {history ? <SettlementList items={history.items.slice(0, 6)}
                onPress={(item) => router.push({ pathname: "/settlements/[id]", params: { id: item.id } })} />
                : null}
            </View>
          </>
        )}

        {/* ruang di bawah daftar agar tombol QRIS mengambang tidak menutup isi (T-17) */}
        <View style={{ height: 112 }} />
      </ScrollView>
      <QrisFab label="QRIS" onPress={() => router.push("/qris")} testID="fab-qris" />

      {/* outlet sheet */}
      <BottomSheet visible={sheet === "outlet"} onClose={() => setSheet(null)} title={hasMultipleOutlets ? "Pilih outlet" : "Outlet"}>
        <View>
          {hasMultipleOutlets ? (
            <AppText variant="caption" color={colors.muted} style={{ paddingBottom: 4 }}>Berlaku juga di Mutasi, Settlement, Transaksi POS, dan Laporan.</AppText>
          ) : null}
          {outletError ? <EmptyState title={outletError} action={<Button title="Coba lagi" onPress={retryOutlets} />} /> : null}
          {!outletList && !outletError ? <ActivityIndicator /> : null}
          {hasMultipleOutlets ? (
            <SheetOption label="Semua outlet" selected={outletId === null} onPress={() => pickOutlet(null)} />
          ) : null}
          {outletList?.map((x) => (
            <SheetOption
              key={x.id}
              label={x.name + (x.status === "INACTIVE" ? " (Nonaktif)" : "")}
              selected={x.id === (onlyOutlet?.id ?? outletId)}
              onPress={() => pickOutlet(x.id)}
            />
          ))}
          {onlyOutlet && !suspended ? (
            <Button title="Tambah outlet" icon="plus" variant="link" style={{ marginTop: 8 }}
              onPress={() => { setSheet(null); router.push("/outlets/form"); }} testID="link-add-outlet" />
          ) : null}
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
  firstLoad: { paddingVertical: 24 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 6 },
  greet: { flexDirection: "row", alignItems: "center", paddingLeft: 16, paddingRight: 8, paddingTop: 4 },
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
  body: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 14 },
  amtRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34 },
  amt: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  amtSub: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26 },
  eye: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  outletLine: { flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 6 },
  hcRows: { paddingHorizontal: 16 },
  posRow: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider, paddingHorizontal: 0 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  linkBtn: { minHeight: 44, justifyContent: "center" },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  section: { marginTop: 10 },
  sectionDivided: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 20 },
  shortcuts: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  shortcut: { flexGrow: 1, flexBasis: "28%", minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.surface },
  b12: { fontFamily: fonts.bold, fontSize: 12 },
  sth: { flexDirection: "row", alignItems: "center", gap: 2 },
  kvs: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
