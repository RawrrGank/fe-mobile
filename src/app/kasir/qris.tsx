import { useLocalSearchParams } from "expo-router";

import { Qris } from "@/components/payments/qris";

export default function KasirQrisRoute() {
  const { outletId } = useLocalSearchParams<{ outletId?: string }>();
  return <Qris kasir initialOutletId={outletId} />;
}
