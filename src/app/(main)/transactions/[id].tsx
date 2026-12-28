import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, Share, StyleSheet, View } from "react-native";

import { useMoney } from "@/hooks/use-money";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { QrMiniIllustration, StoreCoinIllustration } from "@/components/detail-illustrations";
import { TransactionHelp } from "@/components/help";
import { receiptText } from "@/components/pos/receipt";
import { statusColor } from "@/components/payments/status-text";
import { BalanceToggle, AppText, Button, Icon, Screen } from "@/components/ui";
import { useCopy } from "@/hooks/use-copy";
import { useApiQuery } from "@/hooks/use-api-query";
import { errorMessage } from "@/lib/errors";
import { dateLong, timeWib } from "@/lib/format";
import { account } from "@/services/account";
import { orders } from "@/services/orders";
import { outlets } from "@/services/outlets";
import { needsReviewText, payments, sourceLabel, statusLabel, type PaymentDetail, type Status } from "@/services/payments";
import { colors, fonts, radius } from "@/theme";

const MONO = Platform.select({ ios: "Menlo", default: "monospace" });
const stamp = (iso: string) => `${dateLong(iso, "Asia/Jakarta")} · ${timeWib(iso)} WIB`;
const shorten = (value: string) => (value.length > 24 ? `${value.slice(0, 8)}…${value.slice(-12)}` : value);

const explanation: Partial<Record<Status, string>> = {
  EXPIRED: "QR kedaluwarsa. Pelanggan tidak bisa membayar QR ini lagi.",
  CANCELLED: "QR dibatalkan. Pelanggan tidak bisa membayar QR ini lagi.",
  FAILED: "Pembayaran gagal. Periksa hasil transaksi sebelum meminta pelanggan membayar ulang.",
};

const explain = (item: PaymentDetail) => (item.status === "NEEDS_REVIEW"
  ? `${needsReviewText(item.reviewReason)} Sebelum menyerahkan barang, hubungi bantuan dengan kode referensi di bawah.`
  : explanation[item.status]);

/** Detail transaksi: header bergambar → linimasa → dana → kode referensi; transaksi POS punya aksi struk di bawah. */
export default function TransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value: item, error: loadError, retry, refresh } = useApiQuery(["payments", "detail", id], () => payments.detail(id), { enabled: !!id });
  const error = id ? loadError : "Transaksi tidak ditemukan.";
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/transactions");
  };

  // Pembayaran yang masih menunggu punya layar sendiri (QR, Cek, Batalkan).
  if (item?.status === "PENDING") {
    return <Redirect href={{ pathname: item.qrMode === "CPM" ? "/qris-cpm/[id]" : "/qr/[id]", params: { id: item.id } }} />;
  }

  if (error) {
    return (
      <Screen title="Detail Transaksi" back={back}>
        <AppText color={colors.danger}>{error}</AppText>
        <Button title="Coba Lagi" variant="outline" onPress={retry} />
      </Screen>
    );
  }
  if (!item) return <Screen title="Detail Transaksi" back={back}><ActivityIndicator color={colors.tealDark} /></Screen>;
  return <Detail item={item} back={back} refreshItem={refresh} />;
}

function Detail({ item, back, refreshItem }: { item: PaymentDetail; back: () => void; refreshItem: () => Promise<unknown> }) {
  const money = useMoney();
  const pull = usePullRefresh(refreshItem);
  const { copied, copy } = useCopy();
  const outletId = item.outlet?.id;
  const { value: outlet } = useApiQuery(["outlets", "detail", outletId], () => outlets.detail(outletId!), { enabled: !!outletId });
  const orderId = item.orderId;
  const { value: order } = useApiQuery(["orders", "detail", orderId], () => orders.detail(orderId!), { enabled: !!orderId });
  const [sharing, setSharing] = useState(false);

  const done = item.status === "SUCCESS";
  const when = item.completedAt ?? item.createdAt;
  const pos = item.source === "POS" && !!orderId;
  const mdr = item.mdr?.mdrAmount;
  const net = item.mdr?.netAmount;
  const reason = explain(item);
  const note = item.note?.trim();

  const shareReceipt = async () => {
    if (!orderId || sharing) return;
    setSharing(true);
    try {
      const [receipt, merchant] = await Promise.all([
        orders.receipt(orderId),
        account.merchant().catch(() => undefined),
      ]);
      await Share.share({
        message: receiptText({ ...receipt, outletAddress: receipt.outletAddress ?? outlet?.address }, merchant?.businessName),
        title: receipt.orderNumber,
      });
    } catch (failure) {
      Alert.alert("Gagal membagikan struk", errorMessage(failure));
    } finally {
      setSharing(false);
    }
  };

  // Satu kode ditonjolkan supaya jelas kode mana yang disebutkan ke bantuan.
  const main = item.referenceNo
    ? { key: "ref", label: "Nomor referensi", value: item.referenceNo }
    : { key: "id", label: "ID transaksi", value: item.id };
  const refs: { key: string; label: string; value: string }[] = [
    ...(order?.orderNumber ? [{ key: "order", label: "Nomor order", value: order.orderNumber }] : []),
    ...(main.key === "ref" ? [{ key: "id", label: "ID transaksi", value: item.id }] : []),
    ...(item.partnerReferenceNo ? [{ key: "partner", label: "Referensi mitra", value: item.partnerReferenceNo }] : []),
  ];

  return (
    <Screen {...pull}
      title="Detail Transaksi"
      headerRight={<BalanceToggle />}
      back={back}
      footer={pos ? (
        <View style={styles.footer}>
          {done ? <View style={{ flex: 1 }}><Button title="Bagikan" icon="share" variant="outline" loading={sharing} onPress={() => void shareReceipt()} testID="btn-trx-share" /></View> : null}
          <View style={{ flex: 1 }}><Button title={done ? "Lihat struk" : "Lihat pesanan"} icon="receipt" onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id: orderId! } })} testID="btn-trx-receipt" /></View>
        </View>
      ) : undefined}
    >
      {/* Header: nominal + status + ilustrasi warung */}
      <View style={styles.hero}>
        <View style={{ flex: 1, minWidth: 0, paddingBottom: 2 }}>
          <AppText variant="small" weight="semibold" color={colors.muted}>
            {`${item.outlet?.name ?? "Outlet"} · ${item.source === "POS" ? "Kasir (POS)" : item.method}`}
          </AppText>
          <AppText style={styles.amount}>{money(item.amount)}</AppText>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={statusColor[item.status]}>{statusLabel[item.status]}</AppText>
          <AppText variant="caption" color={colors.muted} style={{ marginTop: 8 }}>{stamp(when)}</AppText>
        </View>
        <View style={styles.heroArt}><StoreCoinIllustration width={116} /></View>
      </View>
      {reason ? <AppText color={colors.muted}>{reason}</AppText> : null}
      {item.relatedPaymentId ? (
        <Button title="Lihat pembayaran asal" variant="link" testID="btn-trx-related"
          onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: item.relatedPaymentId! } })} />
      ) : null}

      {/* Linimasa */}
      <View style={styles.card}>
        <Step done title={pos ? "Pesanan dibuat" : "Pembayaran dibuat"}
          sub={`${stamp(item.createdAt)}${order?.cashierName ? ` · Kasir ${order.cashierName}` : ""}`} />
        {done ? (
          <>
            <Step done title="Pembayaran selesai" sub={`${timeWib(when)} WIB · ${item.method} · ${sourceLabel[item.source]}`} />
            {item.settlementId ? (
              <Step done last title="Sudah masuk settlement" sub="Dana sudah diproses ke rekening outlet"
                action="Lihat settlement" onAction={() => router.push({ pathname: "/settlements/[id]", params: { id: item.settlementId! } })} />
            ) : (
              <Step last title="Masuk ke settlement berikutnya" sub={net != null ? `Dana bersih ${money(net)}` : "Sesuai jadwal settlement"} />
            )}
          </>
        ) : (
          <Step done last title={statusLabel[item.status]} sub={stamp(when)} />
        )}
      </View>

      {note ? (
        <View style={[styles.card, { gap: 2 }]}>
          <AppText variant="caption" color={colors.muted}>Catatan</AppText>
          <AppText selectable testID="trx-note">{note}</AppText>
        </View>
      ) : null}

      {/* Dana */}
      {mdr != null || net != null ? (
        <View style={styles.grid}>
          {mdr != null ? <Stat label="Estimasi MDR" value={money(mdr)} /> : null}
          {net != null ? <Stat label="Estimasi dana bersih" value={money(net)} highlight /> : null}
        </View>
      ) : null}

      {(item.status === "EXPIRED" || item.status === "CANCELLED") && item.source === "TERIMA_PEMBAYARAN" ? (
        <Button title="Buat QR baru" onPress={() => router.push({
          pathname: "/qris",
          params: { mode: "amount", amount: String(item.amount), ...(item.outlet ? { outletId: item.outlet.id } : {}) },
        })} />
      ) : null}

      {/* Kode referensi */}
      <View style={styles.refs}>
        <View style={styles.refsTop}>
          <View style={styles.qrBox}><QrMiniIllustration size={66} /></View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <AppText style={{ fontFamily: fonts.extrabold, fontSize: 16 }}>Kode referensi</AppText>
            <AppText variant="caption" color={colors.muted}>{`Sebutkan ${main.label} ini bila menghubungi bantuan.`}</AppText>
            <AppText variant="caption" color={colors.muted} style={{ marginTop: 6 }}>NMID outlet</AppText>
            <AppText selectable style={{ fontFamily: MONO, fontSize: 13 }}>{outlet?.nmid ?? "—"}</AppText>
          </View>
        </View>
        <View style={styles.refRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }}>{main.label}</AppText>
            <AppText selectable style={{ fontFamily: MONO, fontSize: 15, fontWeight: "700" }} testID="main-reference">{main.value}</AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Salin ${main.label}`} hitSlop={4} style={styles.copy}
            onPress={() => copy(main.key, main.value)}>
            <Icon name={copied === main.key ? "check" : "copy"} size={18} color={colors.tealDeep} />
          </Pressable>
        </View>
        {refs.length ? <AppText variant="caption" color={colors.muted} style={{ marginTop: 10 }}>Kode lainnya</AppText> : null}
        {refs.map((ref) => (
          <View key={ref.key} style={styles.refRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="caption" color={colors.muted}>{ref.label}</AppText>
              <AppText style={{ fontFamily: MONO, fontSize: 12.5 }} numberOfLines={1}>{shorten(ref.value)}</AppText>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Salin ${ref.label}`} hitSlop={4} style={styles.copy}
              onPress={() => copy(ref.key, ref.value)}>
              <Icon name={copied === ref.key ? "check" : "copy"} size={18} color={colors.tealDeep} />
            </Pressable>
          </View>
        ))}
      </View>

      <TransactionHelp item={item} />
    </Screen>
  );
}

function Step({ done, title, sub, last, action, onAction }: {
  done?: boolean; title: string; sub: string; last?: boolean; action?: string; onAction?: () => void;
}) {
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <View style={{ alignItems: "center" }}>
        <View style={[styles.node, done ? { backgroundColor: colors.tealDeep } : styles.nodeFuture]}>
          {done ? <Icon name="check" size={14} color={colors.white} strokeWidth={3} /> : null}
        </View>
        {last ? null : <View style={[styles.rail, { backgroundColor: colors.tealDeep }]} />}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 18, gap: 2 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={done ? colors.ink : colors.muted}>{title}</AppText>
        <AppText variant="caption" color={colors.muted}>{sub}</AppText>
        {action ? (
          <Pressable accessibilityRole="button" onPress={onAction} hitSlop={6} style={{ minHeight: 36, flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" }}>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={colors.link}>{action}</AppText>
            <Icon name="chev" size={16} color={colors.link} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={[styles.stat, { backgroundColor: highlight ? colors.tealSoft : colors.surface }]}>
      <AppText variant="caption" color={colors.muted}>{label}</AppText>
      <AppText style={{ fontFamily: fonts.extrabold, fontSize: 16 }} color={highlight ? colors.tealDeep : colors.ink}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "flex-end", gap: 4, backgroundColor: colors.tealSoft, borderRadius: radius.xl, paddingTop: 18, paddingBottom: 18, paddingLeft: 18, paddingRight: 10, overflow: "hidden" },
  heroArt: { marginBottom: -18, marginRight: -4 },
  amount: { fontFamily: fonts.extrabold, fontSize: 32, lineHeight: 40, letterSpacing: -0.5, marginTop: 2, marginBottom: 8 },
  card: { borderWidth: 1, borderColor: colors.borderSoft, borderRadius: radius.lg, padding: 16 },
  node: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  nodeFuture: { borderWidth: 2, borderColor: colors.borderSoft, borderStyle: "dashed" },
  rail: { width: 2, flex: 1, marginVertical: 2 },
  grid: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, gap: 2 },
  refs: { backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  refsTop: { flexDirection: "row", alignItems: "center", gap: 14, paddingBottom: 14 },
  qrBox: { width: 84, height: 84, borderRadius: 14, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  refRow: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, borderStyle: "dashed", borderColor: colors.border, paddingVertical: 2 },
  copy: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  footer: { flexDirection: "row", gap: 10 },
});
