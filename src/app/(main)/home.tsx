import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useUiStore } from "@/store/ui-store";
import { useMoney } from "@/hooks/use-money";
import { PendingQrRow } from "@/components/payments/pending-qr-row";
import { PaymentRow, RevenueChart, SettlementList, SettlementUpcomingCard } from "@/components/home";
import { AppText, BalanceToggle, BottomSheet, Button, confirmDialog, EmptyState, FlatRow, Icon, Logo, Notice, ScheduleStepper, Segmented, SheetOption, SummaryCard } from "@/components/ui";
import { useNeedsReview } from "@/hooks/use-needs-review";
import { useOutletFilter } from "@/hooks/use-outlet-filter";
import { useApiQuery } from "@/hooks/use-api-query";
import { dateLong, firstName, greeting, nextRunLabel, rupiah, timeWib, wibDay } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import { account } from "@/services/account";
import { queryKeys } from "@/lib/query-client";
import { home } from "@/services/home";
import { useMock } from "@/services/http";
import { settlements, settlementsForDay, type SettlementUpcoming } from "@/services/settlements";
import { cartTotals, useCart } from "@/store/cart-store";
import { useOutletStore } from "@/store/outlet-store";
import { setPosActive, usePos } from "@/store/pos-store";
import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";
import { useAuthStore, withSession } from "@/store/session-store";
import { colors, fonts, radius, shadow } from "@/theme";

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
  const hide = useUiStore((s) => !s.balanceVisible);
  const money = useMoney();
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
  // Kueri terpisah: bila gagal, hanya baris ini yang tidak tampil.
  const { items: needsReview, count: needsReviewCount, refresh: refetchNeedsReview } = useNeedsReview(outletId);
  const { refetch: refetchHome } = homeQuery;
  const { refetch: refetchRevenue } = revenueQuery;
  const load = useCallback(async () => {
    setToday(new Date());
    await Promise.all([refetchHome(), refetchRevenue(), refetchNeedsReview()]);
  }, [refetchHome, refetchRevenue, refetchNeedsReview]);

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
      settlements.list({ outletId, size: 1, status: "SUCCESS", now: today }),
    ]);
    const first = successful.data[0];
    // Teksnya menyebut satu tanggal, jadi semua jadwal di tanggal WIB itu dijumlahkan.
    const latest = first
      ? (await settlementsForDay(outletId, wibDay(new Date(first.createdAt)), today)).filter((item) => item.status === "SUCCESS")
      : [];
    const last = first && {
      ...first,
      netAmount: latest.reduce((sum, item) => sum + item.netAmount, 0),
      transactionCount: latest.reduce((sum, item) => sum + item.transactionCount, 0),
    };
    return { items: recent.data, last };
  }, [outletId, today]);
  // Riwayat hanya dimuat saat tab Settlement dibuka.
  const { value: history, error: settlementError, retry: retrySettlements } = useApiQuery(["settlements", "home", outletId, today], loadSettlements, { enabled: tab === "set" });
  // Jadwal berikutnya dipakai di sheet Jadwal settlement, jadi dimuat di kedua tab.
  const { value: upcoming, error: upcomingError, retry: retryUpcoming } = useApiQuery(["settlements", "upcoming", outletId, today], () => settlements.upcoming(outletId, today));
  const todayTotal = revenue?.value?.todayTotal;
  const todayCount = revenue?.value?.todayCount ?? revenue?.value?.daily?.find((day) => day.date === wibDay(today))?.count;
  const last = history?.last;
  const failedItems = history?.items.filter((item) => item.status !== "SUCCESS" && today.getTime() - new Date(item.periodEnd).getTime() <= 7 * 86400000) ?? [];
  const nextToday = upcoming ? wibDay(new Date(upcoming.nextSettlementAt)) === wibDay(today) : false;
  const nextTime = upcoming && nextToday ? timeWib(upcoming.nextSettlementAt) : undefined;
  const nextLabel = upcoming ? nextRunLabel(upcoming.nextSettlementAt, today) : "";
  const outletInactive = (onlyOutlet ?? outlet)?.status === "INACTIVE";
  // Nama outlet sudah ada di pill atas; di kartu hanya perlu saat cakupan "Semua outlet" atau outlet nonaktif.
  const showOutletLine = (hasMultipleOutlets && !outletId) || outletInactive;
  const loadFailed = homeError?.message;
  const unread = current?.unread ?? 0;
  // `undefined` selama belum diketahui: tombol Kasir maupun ajakan aktivasi tidak ditampilkan.
  const storedPos = usePos((state) => state.active);
  const posActive = storedPos ?? current?.posActive;
  const posOff = posActive === false;

  /** Buka katalog Mode Kasir dengan outlet yang sedang dipilih di Beranda. */
  function openKasir() {
    const active = outletList?.filter((item) => item.status === "ACTIVE") ?? [];
    const target = active.find((item) => item.id === outletId)?.id;
    const { checkoutOutletId, selectCheckout } = useOutletStore.getState();
    const go = () => router.push({ pathname: "/kasir", params: { view: "catalog" } });
    // Dengan satu outlet aktif, Mode Kasir memilihnya sendiri.
    if (!target || active.length < 2 || target === checkoutOutletId) return go();
    const apply = () => {
      useCart.getState().clear();
      selectCheckout(target);
      go();
    };
    const count = cartTotals(useCart.getState().items).count;
    if (!count) return apply();
    confirmDialog("Ganti outlet kasir?", `Keranjang berisi ${count} item dari outlet lain dan akan dikosongkan.`, [
      { text: "Batal", style: "cancel" },
      { text: "Ganti outlet", onPress: apply },
    ]);
  }

  function pickOutlet(id: string | null) {
    if (hasMultipleOutlets) {
      selectOutlet(id);
      setBar(null);
    }
    setSheet(null);
  }

  /** Buka hari yang memuat kegagalan terbaru; layar Settlement hanya punya Hari ini dan Kemarin. */
  function openFailedSettlement() {
    const latest = failedItems[0];
    if (!latest) return;
    const day = wibDay(new Date(latest.createdAt));
    if (day === wibDay(new Date())) router.push("/settlements");
    else if (day === wibDay(new Date(Date.now() - 86_400_000))) router.push({ pathname: "/settlements", params: { day: "yesterday" } });
    else router.push({ pathname: "/settlements/[id]", params: { id: latest.id } });
  }

  const eye = <BalanceToggle />;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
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
            <View style={styles.todayCard}>
              {showOutletLine ? <View style={styles.outletLine}>
                <Icon name="store" size={15} />
                <AppText variant="caption" weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>{displayedOutletName}</AppText>
                {outletInactive ? <AppText variant="caption" color={colors.muted}>· Nonaktif</AppText> : null}
              </View> : null}
              <View>
                <AppText variant="caption" color={colors.muted}>QRIS hari ini</AppText>
                <View style={styles.amtRow}>
                  <AppText style={styles.todayAmt} numberOfLines={1} adjustsFontSizeToFit>{todayTotal === undefined ? "—" : money(todayTotal)}</AppText>
                  {eye}
                </View>
                <AppText variant="caption" color={colors.muted}>{todayCount === undefined ? dateLong(today, "Asia/Jakarta") : `${todayCount} transaksi berhasil`}</AppText>
              </View>
              {revenue?.error ? (
                <FlatRow dot={colors.danger} title="QRIS hari ini gagal dimuat" link="Coba lagi" onPress={() => void load()} testID="btn-retry-today" />
              ) : null}
              {needsReview.length ? (
                <FlatRow dot={colors.danger} title={`Perlu ditinjau (${needsReviewCount})`} subtitle="Uang masuk yang tidak cocok dengan tagihan" link="Lihat"
                  onPress={() => router.push({ pathname: "/transactions", params: { status: "NEEDS_REVIEW" } })} testID="needs-review" />
              ) : null}
              <PendingQrRow outletId={outletId} />
              <RevenueChart daily={revenue?.value?.daily} hide={hide} error={revenue?.error} picked={bar} onPick={setBar} onRetry={() => void load()}
                onOpenReports={posOff ? () => router.push("/reports") : undefined} />
            </View>

            {posOff && !suspended ? (
              <View style={styles.posRow}>
                <FlatRow icon="store" title="Kasir (POS)" subtitle="Buat QR dari katalog produk dan pantau stok." link="Aktifkan"
                  bottomBorder={false} onPress={() => router.push("/pos")} testID="card-pos-promo" />
              </View>
            ) : posActive ? (
              // HOME-02: pintasan POS setelah modul aktif. Kasir ada di tombol bawah.
              <View style={styles.shortcuts}>
                {([
                  [require("../../../assets/images/menu/produk.svg"), "Produk", "/pos/products"],
                  [require("../../../assets/images/menu/laporan.svg"), "Laporan", "/reports?tab=sales"],
                ] as const).map(([icon, label, href]) => (
                  <Pressable key={label} style={styles.shortcut} onPress={() => router.push(href)} accessibilityRole="button" testID={`shortcut-${label}`}>
                    <Image source={icon} style={styles.shortcutIcon} contentFit="contain" />
                    <AppText style={{ fontFamily: fonts.bold, fontSize: 14, flex: 1 }} numberOfLines={1}>{label}</AppText>
                    <Icon name="chev" size={16} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View>
              <View style={styles.sectionHead}>
                <AppText variant="h2" style={{ flex: 1 }}>Transaksi terakhir</AppText>
                <Pressable onPress={() => router.push("/transactions")} hitSlop={8} style={[styles.linkBtn, styles.linkRow]} accessibilityRole="button" accessibilityLabel="Lihat semua transaksi" testID="link-all-transactions">
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>Lihat semua</AppText>
                  <Icon name="chev" size={16} color={colors.link} />
                </Pressable>
              </View>
              {payments.length ? (
                payments.slice(0, 3).map((p) => (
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

          </>
        ) : (
          <>
            {failedItems.length ? (
              <FlatRow dot={colors.danger} danger title={`${failedItems.length} settlement gagal dalam 7 hari terakhir`}
                subtitle="Dana ikut jadwal berikutnya setelah rekening diperbaiki." link="Lihat" onPress={openFailedSettlement} testID="failed-settlements" />
            ) : null}

            {/* 1. Total settlement terakhir */}
            <SummaryCard
              variant="arc"
              top={
                <>
                  {useMock ? <AppText variant="caption" weight="bold">Demo settlement</AppText> : null}
                  <AppText variant="caption">Total settlement terakhir</AppText>
                  <View style={styles.amtRow}>
                    <AppText style={styles.amt}>{last ? money(last.netAmount) : history ? "Rp0" : "—"}</AppText>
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
                  <AppText variant="caption" color={colors.muted} style={{ paddingTop: 6 }}>{`Pencairan berikutnya ${nextLabel}`}</AppText>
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
                  <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>Lihat semua</AppText>
                  <Icon name="chev" size={16} color={colors.link} />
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

      </ScrollView>
      <View style={styles.actions}>
        {posActive && !suspended ? (
          <Pressable style={({ pressed }) => [styles.action, styles.actionAlt, pressed && styles.pressed]} onPress={openKasir}
            accessibilityRole="button" accessibilityLabel="Kasir" testID="shortcut-Kasir">
            <Icon name="store" size={20} />
            <AppText style={styles.actionText}>Kasir</AppText>
          </Pressable>
        ) : null}
        {/* Pemilik membuka QRIS statisnya sendiri; nominal lewat Terima Pembayaran, tanpa perlu POS. */}
        <Pressable style={({ pressed }) => [styles.action, styles.actionMain, pressed && styles.pressed]} onPress={() => router.push("/qris")}
          accessibilityRole="button" accessibilityLabel="QRIS" testID="fab-qris">
          <Icon name="qr" size={20} color={colors.white} />
          <AppText style={styles.actionText} color={colors.white}>QRIS</AppText>
        </Pressable>
      </View>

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
          <KV k="Estimasi MDR" v={money(upcoming.pendingMdr)} last />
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
  iconBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 12 },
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
  outletLine: { flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 6 },
  hcRows: { paddingHorizontal: 16 },
  todayCard: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, padding: 16, gap: 12, backgroundColor: colors.white },
  todayAmt: { fontFamily: fonts.extrabold, fontSize: 32, lineHeight: 40, letterSpacing: -0.4, flexShrink: 1 },
  actions: { flexDirection: "row", justifyContent: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.white },
  action: { flex: 1, maxWidth: 180, height: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.ink, ...shadow.floating },
  actionMain: { backgroundColor: colors.ink },
  actionAlt: { backgroundColor: colors.white },
  actionText: { fontFamily: fonts.bold, fontSize: 15 },
  pressed: { opacity: 0.85 },
  posRow: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.divider, paddingHorizontal: 0 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  linkBtn: { minHeight: 44, justifyContent: "center" },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  section: { marginTop: 10 },
  sectionDivided: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 20 },
  shortcuts: { flexDirection: "row", gap: 12 },
  shortcut: { flex: 1, height: 60, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderSoft },
  shortcutIcon: { width: 40, height: 40 },
  b12: { fontFamily: fonts.bold, fontSize: 12 },
  sth: { flexDirection: "row", alignItems: "center", gap: 2 },
  kvs: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
