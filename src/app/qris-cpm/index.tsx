import { useLocalSearchParams } from "expo-router";

import { CpmReceive } from "@/components/payments/cpm-receive";

export default function ReceiveCpm() {
  const { outletId, resume, amount } = useLocalSearchParams<{ outletId?: string; resume?: string; amount?: string }>();
  return <CpmReceive initialOutletId={outletId} resume={resume} initialAmount={amount} />;
}
