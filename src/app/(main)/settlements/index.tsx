import { router, useFocusEffect, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator } from "react-native";

import { SettlementGroups, SettlementUpcomingCard } from "@/components/home";
import { OutletFilter } from "@/components/outlets";
import { AppText, Button, Card, EmptyState, Notice, Screen } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { useMock } from "@/services/http";
import { useOutletStore } from "@/store/outlet-store";
import { settlements } from "@/services/settlements";

export default function SettlementList() {
  const focused = useIsFocused();
  const { scope } = useLocalSearchParams<{ scope?: string }>();
  useFocusEffect(useCallback(() => {
    if (scope === "all") {
      useOutletStore.getState().select(null);
      router.setParams({ scope: undefined });
    }
  }, [scope]));
  const outletId = useOutletStore((state) => state.selectedOutletId);
  const load = useCallback((page: number) => settlements.list({ outletId, page }), [outletId]);
  const { items, error, loading, retry, hasNext, loadMore } = usePagedList(load, (item) => item.id);
  const loadUpcoming = useCallback(async () => {
    if (!focused) return;
    const fetchedAt = new Date();
    const upcoming = await settlements.upcoming(outletId, fetchedAt);
    return { upcoming, fetchedAt };
  }, [focused, outletId]);
  const { value: upcoming, error: upcomingError, retry: retryUpcoming } = usePaymentRequest(loadUpcoming);

  return (
    <Screen title="Semua Settlement" back={() => router.canGoBack() ? router.back() : router.replace("/home")}>
      <OutletFilter />
      {useMock ? <Notice tone="info" icon="info">Demo settlement QRIS</Notice> : null}
      {upcoming ? <SettlementUpcomingCard {...upcoming} allOutlets={!outletId} /> : upcomingError ? (
        <Card>
          <AppText>Jadwal settlement gagal dimuat.</AppText>
          <Button title="Muat ulang jadwal" variant="outline" size="sm" onPress={retryUpcoming} />
        </Card>
      ) : <AppText>Memuat jadwal settlement…</AppText>}
      {items.length || (!loading && !error) ? <SettlementGroups items={items}
        onPress={(item) => router.push({ pathname: "/settlements/[id]", params: { id: item.id } })} /> : null}
      {loading ? <ActivityIndicator /> : null}
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : null}
      {hasNext && !loading && !error ? <Button title="Muat lebih banyak" variant="outline" onPress={loadMore} /> : null}
    </Screen>
  );
}
