import { useLocalSearchParams } from "expo-router";

import { Qris } from "@/components/payments/qris";

export default function QrisRoute() {
  const { outletId, mode } = useLocalSearchParams<{ outletId?: string; mode?: string }>();
  return <Qris initialOutletId={outletId} startDynamic={mode === "amount"} />;
}
