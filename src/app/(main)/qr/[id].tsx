import { useLocalSearchParams } from "expo-router";

import { PaymentQrScreen } from "@/components/payments/payment-qr-screen";

export default function PaymentQrRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaymentQrScreen id={id} />;
}
