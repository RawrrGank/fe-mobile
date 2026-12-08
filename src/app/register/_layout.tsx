import { Stack } from "expo-router";

/**
 * Registration steps 1–4 (prototype onb-rek → onb-email → onb-otp → onb-pass),
 * plus the "No. HP beda dengan data rekening" path (onb-hp → onb-hpktp → onb-live).
 * No token yet.
 */
export default function RegisterLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
