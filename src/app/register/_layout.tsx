import { Redirect, Stack, usePathname } from "expo-router";

import { useMock } from "@/services/http";

/**
 * Registration steps 1–4 (prototype onb-rek → onb-email → onb-otp → onb-pass),
 * plus the "No. HP beda dengan data rekening" path (onb-hp → onb-hpktp → onb-live).
 * No token yet.
 */
export default function RegisterLayout() {
  const pathname = usePathname();
  // TODO(BE): buka alur real setelah PM menentukan urutan password dan OTP email.
  if (!useMock && pathname !== "/register/account") return <Redirect href="/register/account" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
