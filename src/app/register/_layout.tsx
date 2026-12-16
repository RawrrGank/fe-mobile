import { Stack } from "expo-router";

import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";

/**
 * The live API requires a password before sending OTP.
 * The demo keeps the prototype order and simulated phone-update screens.
 */
export default function RegisterLayout() {
  const accountNumber = useOnboarding((s) => s.accountNumber);
  const bankAccountChecked = useOnboarding((s) => s.bankAccountChecked);
  const email = useOnboarding((s) => s.email);
  const phone = useOnboarding((s) => s.phone);
  const passwordSet = useOnboarding((s) => s.passwordSet);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="account" />
      <Stack.Protected guard={useMock || bankAccountChecked}>
        <Stack.Screen name="email" />
      </Stack.Protected>
      <Stack.Protected guard={useMock || (bankAccountChecked && !!email)}>
        <Stack.Screen name="password" />
      </Stack.Protected>
      <Stack.Protected guard={useMock || (!!email && passwordSet)}>
        <Stack.Screen name="otp" />
      </Stack.Protected>
      <Stack.Protected guard={useMock || (!!accountNumber && !!phone)}>
        <Stack.Screen name="phone-mismatch" />
        <Stack.Screen name="phone-ktp" />
        <Stack.Screen name="phone-liveness" />
      </Stack.Protected>
    </Stack>
  );
}
