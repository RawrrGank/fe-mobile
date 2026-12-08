import { useState } from "react";

import { PhotoCard } from "@/components/onboarding/photo-card";
import { Button, Screen, ScreenTitle } from "@/components/ui";
import { PHOTO_SLOTS } from "@/constants/onboarding";
import { useStepNav } from "@/hooks/use-step-nav";
import { useOnboarding } from "@/store/onboarding-store";

const REQUIRED_MSG: Record<string, string> = {
  STOREFRONT: "Foto lokasi usaha wajib",
  PRODUCT_ACTIVITY: "Foto contoh produk wajib",
};

/** Step 9 — prototype `onb-foto`: lokasi usaha (with examples), contoh produk, dokumen pendukung (opsional). */
export default function PhotosStep() {
  const photos = useOnboarding((s) => s.photos);
  const set = useOnboarding((s) => s.set);
  const { next, fromReview } = useStepNav();
  const [tried, setTried] = useState(false);

  const missing = PHOTO_SLOTS.filter((s) => s.required && !photos[s.type]);

  const submit = () => {
    setTried(true);
    if (!missing.length) next(10);
  };

  return (
    <Screen back step={9} footer={<Button title={fromReview ? "Simpan" : "Lanjut"} onPress={submit} testID="btn-next" />}>
      <ScreenTitle
        title="Ambil foto dokumen pendaftaran"
        subtitle="Ambil foto lokasi, contoh produk, serta dokumen pendukung usaha untuk kebutuhan verifikasi."
      />
      {PHOTO_SLOTS.map((s, i) => (
        <PhotoCard
          key={s.type}
          testKey={s.type}
          title={`${i + 1}. ${s.title}`}
          hint={s.hint}
          showExamples={s.showExamples}
          photo={photos[s.type]}
          error={tried && s.required && !photos[s.type] ? REQUIRED_MSG[s.type] : undefined}
          onPicked={(photo) => set({ photos: { ...useOnboarding.getState().photos, [s.type]: photo } })}
        />
      ))}
    </Screen>
  );
}
