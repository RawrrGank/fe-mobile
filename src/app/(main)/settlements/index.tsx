import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator } from "react-native";

import { SettlementGroups } from "@/components/home";
import { BottomSheet, Button, EmptyState, Notice, Screen, SheetOption } from "@/components/ui";
import { usePaymentRequest } from "@/hooks/use-payment-request";
import { settlements } from "@/services/settlements";

export default function SettlementList() {
  const params = useLocalSearchParams<{ outletId?: string }>();
  const [outletId, setOutletId] = useState(typeof params.outletId === "string" ? params.outletId : "all");
  const [choosing, setChoosing] = useState(false);
  const load = useCallback(() => settlements.list(outletId), [outletId]);
  const { value, error, retry } = usePaymentRequest(load);
  const outlets = [{ id: "all", name: "Semua outlet" }, ...(value?.outlets ?? [])];

  return (
    <Screen title="Semua Settlement" back={() => router.canGoBack() ? router.back() : router.replace("/home")}>
      {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} />
        : value === undefined ? <ActivityIndicator />
        : !value ? <EmptyState title="Data settlement belum tersedia" />
        : <>
          <Notice tone="info" icon="info">Demo settlement QRIS</Notice>
          <Button title={outlets.find((outlet) => outlet.id === outletId)?.name ?? "Pilih outlet"} variant="outline"
            onPress={() => setChoosing(true)} />
          <SettlementGroups items={value.items}
            onPress={(item) => router.push({ pathname: "/settlements/[id]", params: { id: item.id, outletId } })} />
          <BottomSheet title="Pilih outlet" visible={choosing} onClose={() => setChoosing(false)}>
            {outlets.map((outlet) => (
              <SheetOption key={outlet.id} label={outlet.name} selected={outlet.id === outletId} onPress={() => {
                setOutletId(outlet.id);
                setChoosing(false);
              }} />
            ))}
          </BottomSheet>
        </>}
    </Screen>
  );
}
