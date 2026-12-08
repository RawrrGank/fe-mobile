import { Stack } from "expo-router";

/** Steps 5–10 + status + revision (prototype onb-jenis … onb-revisi). */
export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="status" options={{ animation: "fade", gestureEnabled: false }} />
      <Stack.Screen name="revision" options={{ animation: "fade", gestureEnabled: false }} />
    </Stack>
  );
}
