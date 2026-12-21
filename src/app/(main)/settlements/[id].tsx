import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";

import { dot } from "@/components/settlements";
import { SectionBand } from "@/components/pos/sales/controls";
import { AppText, Button, EmptyState, FlatRow, Notice, Screen } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, rupiah, timeWib } from "@/lib/format";
import { useMock } from "@/services/http";
import { settlements } from "@/services/settlements";
import { colors, fonts } from "@/theme";

const SOURCE_LABEL = { STATIC_QRIS: "QRIS Statis", TERIMA_PEMBAYARAN: "Terima Pembayaran", POS: "Kasir (POS)" } as const;

/** Plain-language reason; backend may still send a code or a technical sentence (to confirm with backend). */
function reasonText(reason: string | null) {
  if (!reason) return "Pencairan ke rekening tujuan ditolak bank.";
  if (/nonaktif|inactive/i.test(reason)) return "Rekening tujuan sudah tidak aktif, jadi bank menolak pencairan.";
  if (/belum terhubung|not linked|missing/i.test(reason)) return "Outlet ini belum punya rekening pencairan.";
  return reason;
}

/** Detail settlement (Part 3): bersih besar, rumus, rekening, periode, langkah bila gagal, dan pembayaran sebagai baris. */
export default function SettlementDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => {
    const item = await settlements.detail(id);
    // For a failed settlement, check whether the outlet's account has been fixed since then.
    const upcoming = item.status === "FAILED" && item.outlet ? await settlements.upcoming(item.outlet.id).catch(() => undefined) : undefined;
    return { item, upcoming };
  }, [id]);
  const { value, error, retry } = usePaymentRequest(load);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/settlements"));

  if (error) return <Screen title="Detail settlement" back={back}><EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /></Screen>;
  if (!value) return <Screen title="Detail settlement" back={back}><ActivityIndicator /></Screen>;

  const { item, upcoming } = value;
  const failed = item.status === "FAILED";
  const nowAccount = upcoming?.byOutlet[0]?.account;
  // Account active again (reactivated or replaced): the failed amount is retried in a later settlement (STL-03).
  const fixed = failed && nowAccount?.status === "ACTIVE";
  const period = `${dot(timeWib(item.periodStart))}–${dot(timeWib(item.periodEnd))} WIB, ${dateLong(item.periodEnd, "Asia/Jakarta")}`;

  return (
    <Screen title="Detail settlement" back={back} contentStyle={{ gap: 0 }}>
      {useMock ? <Notice tone="info" icon="info">Demo settlement QRIS</Notice> : null}
      <View style={{ paddingTop: 8 }}>
        <AppText variant="small" color={colors.muted}>{`${item.outlet?.name ?? "Outlet"} · settlement ${dot(timeWib(item.periodEnd))} WIB`}</AppText>
        <AppText style={styles.big} color={failed ? colors.danger : colors.ink}>{rupiah(item.netAmount)}</AppText>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={failed ? colors.danger : colors.success}>
          {failed ? "Gagal dicairkan" : "Berhasil dicairkan"}
        </AppText>
        <AppText variant="caption" color={colors.muted} style={{ marginTop: 6 }}>
          {`Kotor ${rupiah(item.grossAmount)} − MDR ${rupiah(item.mdrAmount)} = bersih ${rupiah(item.netAmount)}`}
        </AppText>
      </View>

      {failed ? (
        <View style={styles.fail}>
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
            // TODO(PM): kontak Merchant Care belum ditetapkan (sama dengan Akun → Bantuan).
            onPress={() => Alert.alert("Hubungi Merchant Care", "Hubungi Merchant Care melalui kanal resmi BNI dan sebutkan outlet serta jam settlement ini.")}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.tealDeep}>Hubungi Merchant Care</AppText>
          </Pressable>
        </View>
      ) : null}

      <View style={{ marginTop: 12 }}>
        <FlatRow title="Rekening tujuan" subtitle={item.accountNumberMasked ? `BNI ${item.accountNumberMasked}${item.accountHolderName ? ` · ${item.accountHolderName}` : ""}` : "—"} />
        <FlatRow title="Periode transaksi" subtitle={period} />
        <FlatRow title="Jumlah transaksi" subtitle={`${item.transactionCount} pembayaran`} />
      </View>

      <SectionBand />
      <AppText style={styles.section}>Pembayaran</AppText>
      {!item.payments.length ? <AppText variant="small" color={colors.muted}>Belum ada rincian pembayaran.</AppText> : null}
      {item.payments.map((payment) => (
        <Pressable key={payment.paymentId} accessibilityRole="button"
          onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: payment.paymentId } })}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface }]}>
          <View style={{ flex: 1 }}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{SOURCE_LABEL[payment.source]}</AppText>
            <AppText variant="caption" color={colors.muted}>
              {`${payment.paidAt ? `${dot(timeWib(payment.paidAt))} WIB` : "—"}${payment.mdrAmount ? ` · MDR ${rupiah(payment.mdrAmount)}` : ""}`}
            </AppText>
          </View>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{rupiah(payment.amount)}</AppText>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  big: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 36 },
  fail: { gap: 8, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.divider },
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  section: { fontFamily: fonts.extrabold, fontSize: 16, paddingTop: 16, paddingBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.divider },
});
