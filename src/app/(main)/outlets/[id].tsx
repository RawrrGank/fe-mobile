import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator } from "react-native";

import { AppText, Badge, Button, Card, EmptyState, InfoRow, Screen } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { dateLong, timeWib } from "@/lib/format";
import { useMerchantStatus } from "@/store/merchant-status-store";
import { outlets } from "@/services/outlets";
import { useOutletStore } from "@/store/outlet-store";

const changeLabels = {
  CREATE: "Outlet ditambahkan", UPDATE: "Data outlet diubah", CHANGE_ACCOUNT: "Rekening diganti",
  ACTIVATE: "Outlet diaktifkan", DEACTIVATE: "Outlet dinonaktifkan",
};

const fieldLabels: Record<string, string> = {
  name: "Nama", displayNameQris: "Nama QRIS", address: "Alamat", cityCode: "Kode kota",
  status: "Status", settlementAccount: "Rekening", location: "Lokasi", reason: "Alasan",
};

function display(value: unknown): string {
  if (value === "ACTIVE") return "Aktif";
  if (value === "INACTIVE") return "Nonaktif";
  if (!value || typeof value !== "object") return String(value ?? "—");
  if ("accountNumberMasked" in value) return String(value.accountNumberMasked);
  if ("lat" in value && "lng" in value) return `${value.lat}, ${value.lng}`;
  return Object.values(value).map(display).join(" · ");
}

export default function OutletDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const focused = useIsFocused();
  const revision = useOutletStore((state) => state.revision);
  const load = useCallback(() => focused && revision === useOutletStore.getState().revision
    ? outlets.detail(id) : Promise.resolve(undefined), [focused, id, revision]);
  const { value: outlet, error, retry } = usePaymentRequest(load);
  const edit = (action: string) => router.push({ pathname: "/outlets/form", params: { id, action } });

  return (
    <Screen title="Detail outlet" back={() => router.canGoBack() ? router.back() : router.replace("/outlets")}>
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
      {!outlet && !error ? <ActivityIndicator /> : null}
      {outlet ? <>
        <Card>
          <AppText variant="h2">{outlet.name} {outlet.isPrimary ? "· Utama" : ""}</AppText>
          <Badge label={outlet.status === "ACTIVE" ? "Aktif" : "Nonaktif"} tone={outlet.status === "ACTIVE" ? "ok" : "err"} />
          <InfoRow label="Kode outlet" value={outlet.code} />
          <InfoRow label="Nama QRIS" value={outlet.displayNameQris} />
          <InfoRow label="NMID" value={outlet.nmid ?? "—"} />
          <InfoRow label="Alamat" value={outlet.address} />
          <InfoRow label="Kota" value={outlet.cityName} />
          <InfoRow label="Lokasi" value={outlet.location ? `${outlet.location.lat}, ${outlet.location.lng}` : "—"} />
          <InfoRow label="Rekening pencairan" value={outlet.settlementAccount?.accountNumberMasked ?? "—"} />
          {outlet.settlementAccount ? <InfoRow label="Pemilik rekening" value={outlet.settlementAccount.holderName} last /> : null}
          <Button title="Lihat QRIS statis" variant="outline" onPress={() => router.push({ pathname: "/qris", params: { outletId: id } })} />
        </Card>
        {!suspended ? <>
        <Button title="Ubah data outlet" onPress={() => edit("UPDATE")} />
        <Button title="Ganti rekening" variant="outline" onPress={() => edit("CHANGE_ACCOUNT")} />
        <Button title={outlet.status === "ACTIVE" ? "Nonaktifkan outlet" : "Aktifkan outlet"} variant="outline"
          onPress={() => edit(outlet.status === "ACTIVE" ? "DEACTIVATE" : "ACTIVATE")} />
        </> : null}
        <Card>
          <AppText variant="h2">Kasir</AppText>
          {outlet.cashiers.length ? outlet.cashiers.map((cashier) => (
            <InfoRow key={cashier.id} label={cashier.name} value={`${cashier.username} · ${cashier.active ? "Aktif" : "Nonaktif"}`} />
          )) : <AppText>Belum ada kasir.</AppText>}
        </Card>
        <OutletHistoryList id={id} />
      </> : null}
    </Screen>
  );
}

function OutletHistoryList({ id }: { id: string }) {
  const load = useCallback((page: number) => outlets.history(id, page), [id]);
  const { items, error, loading, retry, hasNext, loadMore } = usePagedList(load, (item) => item.id);
  return <>
    <AppText variant="h2">Riwayat perubahan</AppText>
    {items.map((item) => (
      <Card key={item.id}>
        <AppText weight="bold">{changeLabels[item.changeType]}</AppText>
        <AppText variant="caption">
          {item.otpVerifiedAt ? `${item.actorName} · Terverifikasi OTP` : `Oleh admin wondr · ${item.actorName}`}
        </AppText>
        <AppText variant="caption">{dateLong(item.createdAt, "Asia/Jakarta")} · {timeWib(item.createdAt)} WIB</AppText>
        {Object.entries(item.after ?? {}).filter(([key]) => key !== "source").map(([key, value]) => (
          <InfoRow key={key} label={fieldLabels[key] ?? key}
            value={item.before && key in item.before ? `${display(item.before[key])} → ${display(value)}` : display(value)} />
        ))}
      </Card>
    ))}
    {loading ? <ActivityIndicator /> : null}
    {!loading && !error && !items.length ? <EmptyState title="Belum ada riwayat perubahan" /> : null}
    {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
    {hasNext && !loading && !error ? <Button title="Muat lebih banyak" variant="outline" onPress={loadMore} /> : null}
  </>;
}
