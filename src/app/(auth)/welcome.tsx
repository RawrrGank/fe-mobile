import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { WelcomeSlides } from "@/components/welcome";
import { useDevice } from "@/store/device-store";
import { useOnboarding } from "@/store/onboarding-store";

/** First-launch welcome slides before Masuk (Part 9). Later launches go from the splash straight to /login. */
export default function Welcome() {
  const resetOnboarding = useOnboarding((s) => s.reset);

  return (
    <>
      <StatusBar style="dark" />
      <WelcomeSlides
        onRegister={() => {
          useDevice.getState().markWelcomeSeen();
          resetOnboarding();
          router.push("/register/account");
        }}
        onLogin={() => {
          useDevice.getState().markWelcomeSeen();
          router.push("/login");
        }}
      />
    </>
  );
}
