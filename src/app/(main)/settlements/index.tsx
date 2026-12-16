import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator } from "react-native";

import { SettlementGroups, SettlementUpcomingCard } from "@/components/home";
import { AppText, BottomSheet, Button, Card, EmptyState, Notice, Screen, SheetOption } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { useMock } from "@/services/http";
import { settlements } from "@/services/settlements";

export default function SettlementList() {
  const params = useLocalSearchParams<{ outletId?: string }>();
  const focused = useIsFocused();
  const [outletId, setOutletId] = useState(useMock ? params.outletId ?? "all" : "all");
  const [choosing, setChoosing] = useState(false);
  const load = useCallback((page: number) => settlements.list({ outletId, page }), [outletId]);
  const { items, error, loading, retry, hasNext, loadMore } = usePagedList(load, (item) => item.id);
  const loadUpcoming = useCallback(async () => {
    if (!focused) return;
    const fetchedAt = new Date();
    const upcoming = await settlements.upcoming(outletId, fetchedAt);
    return { upcoming, fetchedAt };
  }, [focused, outletId]);
  const { value: upcoming, error: upcomingError, retry: retryUpcoming } = usePaymentRequest(loadUpcoming);
  const outlets = [{ id: "all", name: "Semua outlet" }, ...settlements.outlets];

  return (
    <Screen title="Semua Settlement" back={() => router.canGoBack() ? router.back() : router.replace("/home")}>
      {useMock ? <>
        <Notice tone="info" icon="info">Demo settlement QRIS</Notice>
        <Button title={outlets.find((outlet) => outlet.id === outletId)?.name ?? "Pilih outlet"} variant="outline"
          onPress={() => setChoosing(true)} />
        <BottomSheet title="Pilih outlet" visible={choosing} onClose={() => setChoosing(false)}>
          {outlets.map((outlet) => (
            <SheetOption key={outlet.id} label={outlet.name} selected={outlet.id === outletId} onPress={() => {
              setOutletId(outlet.id);
              setChoosing(false);
            }} />
          ))}
        </BottomSheet>
      </> : null}
      {upcoming ? <SettlementUpcomingCard {...upcoming} /> : upcomingError ? (
        <Card>
          <AppText>Jadwal settlement gagal dimuat.</AppText>
          <Button title="Muat ulang jadwal" variant="outline" size="sm" onPress={retryUpcoming} />
        </Card>
      ) : <AppText>Memuat jadwal settlement…</AppText>}
      {items.length || (!loading && !error) ? <SettlementGroups items={items}
        onPress={(item) => router.push({ pathname: "/settlements/[id]", params: { id: item.id, outletId } })} /> : null}
      {loading ? <ActivityIndicator /> : null}
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
      {hasNext && !loading && !error ? <Button title="Muat lebih banyak" variant="outline" onPress={loadMore} /> : null}
    </Screen>
  );
}
