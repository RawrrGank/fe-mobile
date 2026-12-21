import { useLocalSearchParams } from "expo-router";

import { Qris } from "@/components/payments/qris";

export default function QrisRoute() {
  const { outletId, mode, amount } = useLocalSearchParams<{ outletId?: string; mode?: string; amount?: string }>();
  return <Qris initialOutletId={outletId} startDynamic={mode === "amount"} initialAmount={amount} />;
}
