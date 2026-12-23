import { Redirect, router } from "expo-router";

import { ActivityIndicator } from "react-native";

import { AppText, Button, Screen } from "@/components/ui";
import { DynamicPayment } from "@/components/payments/dynamic-payment";
import { useApiQuery } from "@/hooks/use-api-query";
import { payments } from "@/services/payments";
import { useActiveQr } from "@/store/active-qr-store";
import { colors } from "@/theme";

const leave = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/home");
};

/**
 * Layar QR untuk satu pembayaran (rute /qr/[id]). QR diambil dari memori sesi perangkat ini; bila
 * tidak ada, dari GET /payments/{id} hanya jika backend mengirim `qrString`. Selain itu layar
 * menampilkan status, Cek Pembayaran, dan Batalkan QR.
 */
export function PaymentQrScreen({ id }: { id: string }) {
  const entry = useActiveQr((state) => state.items.find((item) => item.paymentId === id));
  const { value, error, retry } = useApiQuery(["payments", "detail", id], () => payments.detail(id));

  if (error) {
    return (
      <Screen title="Terima Pembayaran" back={leave}>
        <AppText color={colors.danger}>{error}</AppText>
        <Button title="Coba Lagi" variant="outline" onPress={retry} />
      </Screen>
    );
  }
  if (!value) return <Screen title="Terima Pembayaran" back={leave}><ActivityIndicator color={colors.tealDark} /></Screen>;
  if (value.qrMode === "CPM") return <Redirect href={{ pathname: "/qris-cpm/[id]", params: { id } }} />;

  return (
    <DynamicPayment
      key={id}
      qr={{
        paymentId: id,
        amount: value.amount,
        outlet: value.outlet,
        status: value.status,
        qrString: entry?.qrString ?? value.qrString,
        validityPeriod: entry?.validityPeriod ?? value.validityPeriod,
        note: entry?.note,
      }}
      onBack={leave}
      onNew={(sameAmount) => router.replace({
        pathname: "/qris",
        params: { mode: "amount", ...(value.outlet ? { outletId: value.outlet.id } : {}), ...(sameAmount ? { amount: String(value.amount) } : {}) },
      })}
    />
  );
}
