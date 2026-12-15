import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, Pressable } from "react-native";

import { PaymentRow } from "@/components/home";
import { AppText, Badge, Button, Card, EmptyState, InfoRow, Notice, Screen } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, rupiah, timeWib } from "@/lib/format";
import { settlements } from "@/services/settlements";

export default function SettlementDetail() {
  const { id, outletId } = useLocalSearchParams<{ id: string; outletId?: string }>();
  const outlet = typeof outletId === "string" ? outletId : "all";
  const load = useCallback(() => settlements.list(outlet), [outlet]);
  const { value, error, retry } = usePaymentRequest(load);
  const item = value?.items.find((settlement) => settlement.id === id);
  const outletName = value?.outlets.find((entry) => entry.id === outlet)?.name;

  return (
    <Screen title="Detail Settlement" back={() => router.canGoBack() ? router.back() : router.replace({
      pathname: "/settlements", params: { outletId: outlet },
    })}>
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
        : value === undefined ? <ActivityIndicator />
        : !item || !value ? <EmptyState title={value ? "Settlement tidak ditemukan" : "Data settlement belum tersedia"} />
        : <>
          <Notice tone="info" icon="info">Demo settlement QRIS</Notice>
          <Card>
            <AppText variant="caption">{outletName ?? "Semua outlet"}</AppText>
            <AppText variant="title">{rupiah(item.netAmount)}</AppText>
            <Badge label="Berhasil" tone="ok" />
          </Card>
          <Card>
            <InfoRow label="Jam transaksi" value={`${timeWib(item.periodFrom)} – ${timeWib(item.periodTo)} WIB`} />
            <InfoRow label="Tanggal settlement" value={dateLong(item.settledAt, "Asia/Jakarta")} />
            <InfoRow label="Waktu" value={`${timeWib(item.settledAt)} WIB`} />
            <InfoRow label="Rekening tujuan" value={`BNI ${value.accountMasked}`} />
            <InfoRow label="Jumlah transaksi" value={String(item.transactionCount)} />
            <InfoRow label="Nominal kotor" value={rupiah(item.grossAmount)} />
            <InfoRow label="Biaya MDR" value={rupiah(item.mdrAmount)} last />
          </Card>
          <AppText variant="h2">Transaksi</AppText>
          {item.payments.map((payment) => (
            <Pressable key={payment.id} accessibilityRole="button"
              onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: payment.id } })}>
              <PaymentRow payment={payment} />
            </Pressable>
          ))}
        </>}
    </Screen>
  );
}
