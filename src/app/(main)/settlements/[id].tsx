import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, Pressable } from "react-native";

import { AppText, Badge, Button, Card, EmptyState, InfoRow, Notice, Screen } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, rupiah, timeWib } from "@/lib/format";
import { useMock } from "@/services/http";
import { settlements } from "@/services/settlements";

export default function SettlementDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => settlements.detail(id), [id]);
  const { value: item, error, retry } = usePaymentRequest(load);

  return (
    <Screen title="Detail Settlement" back={() => router.canGoBack() ? router.back() : router.replace("/settlements")}>
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
        : item === undefined ? <ActivityIndicator />
        : <>
          {useMock ? <Notice tone="info" icon="info">Demo settlement QRIS</Notice> : null}
          <Card>
            <AppText variant="caption">{item.outlet?.name ?? "—"} {item.outlet?.code}</AppText>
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
          {!item.payments.length ? <AppText>Belum ada rincian pembayaran.</AppText> : null}
          {item.payments.map((payment) => (
            <Pressable key={payment.paymentId} accessibilityRole="button"
              onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: payment.paymentId } })}>
              <Card>
                <InfoRow label={payment.referenceNo ?? "Pembayaran QRIS"} value={rupiah(payment.amount)} />
                <InfoRow label="Biaya MDR" value={rupiah(payment.mdrAmount)} />
                {payment.paidAt ? <InfoRow label="Waktu pembayaran" value={`${dateLong(payment.paidAt, "Asia/Jakarta")} · ${timeWib(payment.paidAt)} WIB`} /> : null}
                <InfoRow label="Dana bersih" value={rupiah(payment.netAmount)} last />
              </Card>
            </Pressable>
          ))}
        </>}
    </Screen>
  );
}
