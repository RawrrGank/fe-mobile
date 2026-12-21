import { router } from "expo-router";
import { ActivityIndicator, Pressable } from "react-native";

import { AppText, Badge, Button, Card, EmptyState, InfoRow, Screen } from "@/components/ui";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { useOutlets } from "@/hooks/use-outlets";

export default function OutletsScreen() {
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const { value, error, retry } = useOutlets();
  return (
    <Screen title="Outlet" back>
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
      {!value && !error ? <ActivityIndicator /> : null}
      {value?.length === 0 ? <EmptyState title="Outlet utama belum tersedia. Hubungi dukungan merchant." /> : null}
      {value?.map((outlet) => (
        <Pressable key={outlet.id} accessibilityRole="button"
          onPress={() => router.push({ pathname: "/outlets/[id]", params: { id: outlet.id } })}>
          <Card>
            <AppText variant="h2">{outlet.name} {outlet.isPrimary ? "· Utama" : ""}</AppText>
            <Badge label={outlet.status === "ACTIVE" ? "Aktif" : "Nonaktif"} tone={outlet.status === "ACTIVE" ? "ok" : "err"} />
            <AppText>{outlet.address}</AppText>
            <InfoRow label="Kode outlet" value={outlet.code} />
            <InfoRow label="NMID" value={outlet.nmid} />
            <InfoRow label="Rekening pencairan" value={outlet.settlementAccount?.accountNumberMasked ?? "—"} />
            <InfoRow label="Kasir" value={String(outlet.cashierCount)} last />
          </Card>
        </Pressable>
      ))}
      {value?.length && !suspended ? <Button title={value.length >= 10 ? "Maksimal 10 outlet" : "Tambah outlet"}
        disabled={value.length >= 10} onPress={() => router.push("/outlets/form")} /> : null}
    </Screen>
  );
}
