import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { WelcomeSlides } from "@/components/welcome";
import { markWelcomeSeen } from "@/lib/welcome-seen";
import { useOnboarding } from "@/store/onboarding-store";

/** First-launch welcome slides before Masuk (Part 9). Later launches go from the splash straight to /login. */
export default function Welcome() {
  const resetOnboarding = useOnboarding((s) => s.reset);

  return (
    <>
      <StatusBar style="dark" />
      <WelcomeSlides
        onRegister={() => {
          markWelcomeSeen();
          resetOnboarding();
          router.push("/register/account");
        }}
        onLogin={() => {
          markWelcomeSeen();
          router.push("/login");
        }}
      />
    </>
  );
}
