import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, useWindowDimensions, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { dot } from "@/components/settlements";
import { SettlementFlowIllustration } from "@/components/detail-illustrations";
import { BalanceToggle, AppText, Button, EmptyState, Icon, Notice, Screen } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { dateLong, rupiah, timeWib } from "@/lib/format";
import { useMock } from "@/services/http";
import { settlements } from "@/services/settlements";
import { supportTicketsEnabled } from "@/services/support";
import { colors, fonts, radius } from "@/theme";

const SOURCE_LABEL = { STATIC_QRIS: "QRIS Statis", TERIMA_PEMBAYARAN: "Terima Pembayaran", POS: "Kasir (POS)" } as const;

/** Plain-language reason; backend may still send a code or a technical sentence (to confirm with backend). */
function reasonText(reason: string | null) {
  if (!reason) return "Pencairan ke rekening tujuan ditolak bank.";
  if (/nonaktif|inactive/i.test(reason)) return "Rekening tujuan sudah tidak aktif, jadi bank menolak pencairan.";
  if (/belum terhubung|not linked|missing/i.test(reason)) return "Outlet ini belum punya rekening pencairan.";
  return reason;
}

/** Detail settlement: band ilustrasi alur dana + nominal bersih, tiket rincian (rekening, periode, kotor − MDR), langkah bila gagal, pembayaran, bagikan bukti. */
export default function SettlementDetail() {
  const money = useMoney();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => {
    const item = await settlements.detail(id);
    // For a failed settlement, check whether the outlet's account has been fixed since then.
    const upcoming = item.status === "FAILED" && item.outlet ? await settlements.upcoming(item.outlet.id).catch(() => undefined) : undefined;
    return { item, upcoming };
  }, [id]);
  const { value, error, retry, refresh } = useApiQuery(["settlements", "detail", id], load);
  const pull = usePullRefresh(refresh);
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/settlements"));

  if (error) return <Screen title="Detail settlement" back={back}><EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /></Screen>;
  if (!value) return <Screen title="Detail settlement" back={back}><ActivityIndicator /></Screen>;

  const { item, upcoming } = value;
  const failed = item.status === "FAILED";
  const nowAccount = upcoming?.byOutlet[0]?.account;
  // Account active again (reactivated or replaced): the failed amount is retried in a later settlement (STL-03).
  const fixed = failed && nowAccount?.status === "ACTIVE";
  const range = `${dot(timeWib(item.periodStart))}–${dot(timeWib(item.periodEnd))} WIB`;
  const settleAt = dot(timeWib(item.periodEnd));
  const band = failed ? colors.dangerBg : colors.teal;
  const artWidth = Math.min(358, width - 32);
  const first = item.payments[0];
  const summary = item.payments.length
    ? `${item.payments.length} pembayaran${first ? ` · ${SOURCE_LABEL[first.source]}${first.paidAt ? ` ${dot(timeWib(first.paidAt))} WIB` : ""}` : ""}`
    : "Belum ada rincian pembayaran.";

  const share = () => void Share.share({
    title: "Bukti pencairan",
    message: [
      "Bukti pencairan settlement",
      item.outlet?.name,
      `Settlement ${settleAt} WIB · ${dateLong(item.periodEnd, "Asia/Jakarta")}`,
      `Dicairkan ke BNI ${item.accountNumberMasked ?? "—"}${item.accountHolderName ? ` a.n. ${item.accountHolderName}` : ""}`,
      `Kotor ${rupiah(item.grossAmount)} − MDR ${rupiah(item.mdrAmount)} = bersih ${rupiah(item.netAmount)}`,
    ].filter(Boolean).join("\n"),
  });

  return (
    <Screen {...pull} title="Detail settlement" headerRight={<BalanceToggle />} back={back} background={colors.surface} headerBackground={band} contentStyle={{ padding: 0, gap: 0 }}>
      {/* Band: ilustrasi alur dana + nominal */}
      <View style={[styles.band, { backgroundColor: band }]}>
        <View style={{ alignItems: "center" }}><SettlementFlowIllustration width={artWidth} failed={failed} /></View>
        <View style={{ alignItems: "center", paddingHorizontal: 16, paddingTop: 6 }}>
          <View style={styles.statusRow}>
            <Icon name={failed ? "alert" : "check"} size={16} color={failed ? colors.danger : colors.ink} strokeWidth={3} />
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={failed ? colors.danger : colors.ink}>
              {failed ? "Dana gagal dicairkan" : "Dana berhasil dicairkan"}
            </AppText>
          </View>
          <AppText style={styles.big} color={failed ? colors.danger : colors.ink}>{money(item.netAmount)}</AppText>
          <AppText variant="small" weight="semibold">{`${dateLong(item.periodEnd, "Asia/Jakarta")} · Settlement ${settleAt} WIB`}</AppText>
        </View>
      </View>

      {/* Tiket rincian */}
      <View style={styles.ticket}>
        <KV label="Outlet" value={item.outlet?.name ?? "—"} />
        <KV label="Rekening tujuan" value={item.accountNumberMasked ? `BNI ${item.accountNumberMasked}` : "—"} />
        {item.accountHolderName ? <KV label="Atas nama" value={item.accountHolderName} /> : null}
        <KV label="Periode transaksi" value={range} />
        <KV label="Jumlah transaksi" value={`${item.transactionCount} pembayaran`} last />
        <View style={styles.perforation}>
          <View style={[styles.notch, { left: -27 }]} />
          <View style={[styles.notch, { right: -27 }]} />
        </View>
        <KV label="Kotor" value={money(item.grossAmount)} />
        <KV label="MDR" value={`− ${money(item.mdrAmount)}`} />
        <KV label="Bersih" value={money(item.netAmount)} strong color={failed ? colors.danger : colors.tealDeep} last />
      </View>

      {failed ? (
        <View style={[styles.fail, { marginHorizontal: 16 }]}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>{fixed ? "Rekening sudah bisa dipakai" : "Kenapa gagal?"}</AppText>
          <AppText variant="small" color={colors.muted}>
            {fixed
              ? `${reasonText(item.failureReason)} Rekening outlet sekarang ${nowAccount?.accountNumberMasked} dan aktif, jadi dana ini ikut dicairkan pada settlement setelah rekening aktif.`
              : `${reasonText(item.failureReason)} Dana tidak hilang: setelah rekening diganti, dana ikut settlement berikutnya.`}
          </AppText>
          {!fixed && item.outlet ? (
            <Button title="Ganti rekening outlet" onPress={() => router.push({ pathname: "/outlets/form", params: { id: item.outlet!.id, action: "CHANGE_ACCOUNT" } })} />
          ) : null}
          <Pressable accessibilityRole="button" style={styles.link}
            // TODO(PM): kontak Merchant Care belum ditetapkan, jadi tanpa fitur pengaduan hanya tampil petunjuk.
            onPress={() => supportTicketsEnabled ? router.push({ pathname: "/help/new", params: {
              category: "SETTLEMENT", description: `Settlement gagal, ID ${item.id}${item.outlet ? `, outlet ${item.outlet.name}` : ""}. `,
            } }) : Alert.alert("Hubungi Merchant Care", "Hubungi Merchant Care melalui kanal resmi BNI dan sebutkan outlet serta jam settlement ini.")}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.link}>Hubungi Merchant Care</AppText>
          </Pressable>
        </View>
      ) : null}

      {/* Pembayaran di settlement ini */}
      <View style={styles.accordion}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} disabled={!item.payments.length}
          onPress={() => setOpen((value) => !value)} style={styles.accHead}>
          <View style={{ flex: 1 }}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 15 }}>Pembayaran di settlement ini</AppText>
            <AppText variant="caption" color={colors.muted}>{summary}</AppText>
          </View>
          <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}><Icon name="down" size={18} color={colors.muted} /></View>
        </Pressable>
        {open ? item.payments.map((payment) => (
          <Pressable key={payment.paymentId} accessibilityRole="button"
            onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: payment.paymentId } })}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
            <View style={{ flex: 1 }}>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{SOURCE_LABEL[payment.source]}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {`${payment.paidAt ? `${dot(timeWib(payment.paidAt))} WIB` : "—"}${payment.mdrAmount ? ` · MDR ${money(payment.mdrAmount)}` : ""}`}
              </AppText>
            </View>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{money(payment.amount)}</AppText>
          </Pressable>
        )) : null}
      </View>

      {!failed ? <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><Button title="Bagikan bukti" icon="share" onPress={share} testID="btn-settlement-share" /></View> : null}
      {useMock ? <View style={{ padding: 16 }}><Notice tone="info" icon="info">Demo settlement QRIS</Notice></View> : null}
      <View style={{ height: 24 }} />
    </Screen>
  );
}

function KV({ label, value, strong, color, last }: { label: string; value: string; strong?: boolean; color?: string; last?: boolean }) {
  return (
    <View style={[styles.kv, last && { borderBottomWidth: 0 }]}>
      <AppText variant="small" color={colors.muted}>{label}</AppText>
      <AppText style={{ flexShrink: 1, textAlign: "right", fontFamily: strong ? fonts.extrabold : fonts.semibold, fontSize: 14 }} color={color ?? colors.ink}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { paddingBottom: 70, overflow: "hidden" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  big: { fontFamily: fonts.extrabold, fontSize: 38, lineHeight: 46, letterSpacing: -0.6, marginTop: 8 },
  ticket: {
    marginTop: -48, marginHorizontal: 16, backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6,
    shadowColor: "#12302D", shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 4,
  },
  kv: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.divider },
  perforation: { marginVertical: 8, marginHorizontal: -16, borderTopWidth: 2, borderStyle: "dashed", borderColor: colors.border, borderRadius: 1 },
  notch: { position: "absolute", top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.surface },
  fail: { gap: 8, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.divider },
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  accordion: { marginTop: 14, marginHorizontal: 16, backgroundColor: colors.white, borderRadius: radius.lg, overflow: "hidden" },
  accHead: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: colors.divider },
});
