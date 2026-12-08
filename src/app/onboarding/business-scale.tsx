import { OptionCard, Screen, ScreenTitle } from "@/components/ui";
import { BUSINESS_SCALES } from "@/constants/onboarding";
import { useStepNav } from "@/hooks/use-step-nav";
import { useOnboarding } from "@/store/onboarding-store";

/** Step 6 — prototype `onb-besar`. Tap a card → next step. */
export default function BusinessScaleStep() {
  const value = useOnboarding((s) => s.businessScale);
  const set = useOnboarding((s) => s.set);
  const { next } = useStepNav();

  return (
    <Screen back step={6}>
      <ScreenTitle title="Pilih besaran usaha" />
      {BUSINESS_SCALES.map((s) => (
        <OptionCard
          key={s.code}
          title={s.title}
          description={s.description}
          selected={value === s.code}
          onPress={() => {
            set({ businessScale: s.code });
            next(7);
          }}
        />
      ))}
    </Screen>
  );
}
