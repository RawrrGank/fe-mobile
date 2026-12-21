import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, View } from "react-native";

import { AppText, Button, Screen } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { rupiah } from "@/lib/format";
import { orders } from "@/services/orders";
import { outlets } from "@/services/outlets";
import { payments, sourceLabel, statusLabel } from "@/services/payments";
import { colors } from "@/theme";

const formatTime = (iso: string) => new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short",
}).format(new Date(iso)) + " WIB";

export default function TransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => id ? payments.detail(id) : Promise.reject(new Error("Transaksi tidak ditemukan.")), [id]);
  const { value: item, error, retry } = usePaymentRequest(load);

  return (
    <Screen title="Detail Transaksi" back={() => {
      if (router.canGoBack()) router.back();
      else router.replace("/transactions");
    }}>
      {error ? <>
        <AppText color={colors.danger}>{error}</AppText>
        <Button title="Coba Lagi" variant="outline" onPress={retry} />
      </> : item ? <>
        <View style={{ alignItems: "center", backgroundColor: colors.surface, borderRadius: 20, padding: 20, gap: 4 }}>
          <AppText color={colors.muted}>{sourceLabel[item.source]}</AppText>
          <AppText variant="h1">{rupiah(item.amount)}</AppText>
          <AppText color={item.status === "SUCCESS" ? colors.success : colors.ink}>{statusLabel[item.status]}</AppText>
        </View>
        <Field label="Outlet" value={item.outlet?.name ?? "—"} />
        {item.outlet ? <PaymentOutletNmid id={item.outlet.id} /> : null}
        <Field label="ID transaksi" value={item.id} />
        <Field label="Metode pembayaran" value={item.method} />
        <Field label="Waktu transaksi" value={formatTime(item.createdAt)} />
        {item.completedAt && <Field label="Waktu selesai" value={formatTime(item.completedAt)} />}
        {item.referenceNo && <Field label="Nomor referensi" value={item.referenceNo} />}
        {item.partnerReferenceNo && <Field label="Referensi mitra" value={item.partnerReferenceNo} />}
        {item.orderId ? <PaymentOrder id={item.orderId} /> : null}
        {item.mdr?.mdrAmount != null && <Field label="Estimasi MDR" value={rupiah(item.mdr.mdrAmount)} />}
        {item.settlementId ? <Button title="Lihat settlement" variant="outline"
          onPress={() => router.push({ pathname: "/settlements/[id]", params: { id: item.settlementId! } })} /> : null}
        {item.mdr?.netAmount != null && <Field label="Estimasi dana bersih" value={rupiah(item.mdr.netAmount)} />}
      </> : <ActivityIndicator color={colors.tealDark} />}
    </Screen>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.divider, paddingBottom: 10, gap: 4 }}>
      <AppText variant="caption" color={colors.muted}>{label}</AppText>
      <AppText selectable>{value}</AppText>
    </View>
  );
}

function PaymentOutletNmid({ id }: { id: string }) {
  const load = useCallback(() => outlets.detail(id), [id]);
  const { value } = usePaymentRequest(load);
  return <Field label="NMID outlet" value={value?.nmid ?? "—"} />;
}

function PaymentOrder({ id }: { id: string }) {
  const load = useCallback(() => orders.detail(id), [id]);
  const { value } = usePaymentRequest(load);
  return <>
    <Field label="Nomor order" value={value?.orderNumber ?? "—"} />
    <Button title="Lihat order" variant="outline" onPress={() => router.push({ pathname: "/kasir/order/[id]", params: { id } })} />
  </>;
}
