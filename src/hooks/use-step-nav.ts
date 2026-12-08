import { router } from "expo-router";

import { stepRoute } from "@/lib/routing";
import { useOnboarding } from "@/store/onboarding-store";

/**
 * After a step is saved: go to the next step, or back to the summary
 * when the user came from "Ubah" on "Periksa lagi data kamu" (prototype onb-next / fromSum).
 */
export function useStepNav() {
  const returnToReview = useOnboarding((s) => s.returnToReview);
  const set = useOnboarding((s) => s.set);

  return {
    fromReview: returnToReview,
    next(nextStep: number) {
      if (returnToReview) {
        set({ returnToReview: false });
        router.dismissTo("/onboarding/review");
      } else {
        router.push(stepRoute(nextStep));
      }
    },
  };
}
