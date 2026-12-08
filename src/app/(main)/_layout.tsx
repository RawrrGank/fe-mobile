import { Redirect, Stack } from "expo-router";

import { useSession } from "@/store/session-store";

/** Home is only shown after (dummy) login or after the application is approved. */
export default function MainLayout() {
  const user = useSession((s) => s.user);
  if (!user) return <Redirect href="/login" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
