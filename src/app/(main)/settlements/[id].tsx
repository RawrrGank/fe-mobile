import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, Pressable } from "react-native";

import { AppText, Badge, Button, Card, EmptyState, InfoRow, Notice, Screen } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, rupiah, timeWib } from "@/lib/format";
import { useMock } from "@/services/http";
import { settlements } from "@/services/settlements";

export default function SettlementDetail() {
  const { id, outletId } = useLocalSearchParams<{ id: string; outletId?: string }>();
  const outlet = typeof outletId === "string" ? outletId : "all";
  const load = useCallback(() => settlements.detail(id, outlet), [id, outlet]);
  const { value: item, error, retry } = usePaymentRequest(load);
  const outletName = settlements.outlets.find((entry) => entry.id === outlet)?.name;

  return (
    <Screen title="Detail Settlement" back={() => router.canGoBack() ? router.back() : router.replace({
      pathname: "/settlements", params: { outletId: outlet },
    })}>
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
        : item === undefined ? <ActivityIndicator />
        : <>
          {useMock ? <Notice tone="info" icon="info">Demo settlement QRIS</Notice> : null}
          <Card>
            {useMock ? <AppText variant="caption">{outletName ?? "Semua outlet"}</AppText> : null}
            <AppText variant="title">{rupiah(item.netAmount)}</AppText>
            <Badge label={item.status === "SUCCESS" ? "Berhasil" : "Gagal"} tone={item.status === "SUCCESS" ? "ok" : "err"} />
          </Card>
          {item.failureReason ? <Notice tone="err">{item.failureReason}</Notice> : null}
          <Card>
            <InfoRow label="Mulai periode" value={`${dateLong(item.periodStart, "Asia/Jakarta")} · ${timeWib(item.periodStart)} WIB`} />
            <InfoRow label="Akhir periode" value={`${dateLong(item.periodEnd, "Asia/Jakarta")} · ${timeWib(item.periodEnd)} WIB`} />
            <InfoRow label="Tanggal settlement" value={dateLong(item.createdAt, "Asia/Jakarta")} />
            <InfoRow label="Waktu" value={`${timeWib(item.createdAt)} WIB`} />
            <InfoRow label="Rekening tujuan" value={item.accountNumberMasked ? `BNI wondr ${item.accountNumberMasked}` : "—"} />
            {item.accountHolderName ? <InfoRow label="Pemilik rekening" value={item.accountHolderName} /> : null}
            <InfoRow label="Jumlah transaksi" value={String(item.transactionCount)} />
            <InfoRow label="Nominal kotor" value={rupiah(item.grossAmount)} />
            <InfoRow label="Biaya MDR" value={rupiah(item.mdrAmount)} last />
          </Card>
          <AppText variant="h2">Transaksi</AppText>
          {item.payments.map((payment) => (
            <Pressable key={payment.paymentId} accessibilityRole="button"
              onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: payment.paymentId } })}>
              <Card>
                <InfoRow label={payment.referenceNo ?? "Pembayaran QRIS"} value={rupiah(payment.amount)} />
                <InfoRow label="Dana bersih" value={rupiah(payment.netAmount)} last />
              </Card>
            </Pressable>
          ))}
        </>}
    </Screen>
  );
}
