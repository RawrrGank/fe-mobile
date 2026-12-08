import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { PhotoCard } from "@/components/onboarding/photo-card";
import { AppText, Button, Notice, Screen, ScreenTitle } from "@/components/ui";
import { PHOTO_SLOTS } from "@/constants/onboarding";
import { useOnboarding } from "@/store/onboarding-store";
import type { DocumentType } from "@/types";

/** Prototype `onb-revisi`: only the photos BNI flagged, then "Kirim ulang". */
export default function RevisionScreen() {
  const o = useOnboarding();
  const [fixed, setFixed] = useState<DocumentType[]>([]);
  const allFixed = o.revisionNotes.every((n) => fixed.includes(n.type));

  const resubmit = () => {
    // TODO(integrasi): kirim ulang pendaftaran ke backend.
    o.set({ status: "submitted", submittedAt: new Date().toISOString(), revisionNotes: [] });
    router.replace("/onboarding/status");
  };

  return (
    <Screen headerRight={<View />} footer={<Button title="Kirim ulang" disabled={!allFixed} onPress={resubmit} testID="btn-resubmit" />}>
      <ScreenTitle title="Perbaiki dokumen pendaftaran" subtitle="Data lain sudah sesuai. Cukup unggah ulang foto berikut." />

      {o.revisionNotes.map((n) => (
        <Notice key={n.type} tone="err" title={n.title}>
          <AppText variant="small" color="#7E2218">
            {n.note}
          </AppText>
        </Notice>
      ))}

      {o.revisionNotes.map((n, i) => {
        const slot = PHOTO_SLOTS.find((s) => s.type === n.type);
        return (
          <PhotoCard
            key={n.type}
            testKey={n.type}
            title={`${i + 1}. ${slot?.title ?? n.type}`}
            hint={slot?.hint ?? ""}
            showExamples
            photo={o.photos[n.type]}
            fixRequired={!fixed.includes(n.type)}
            onPicked={(photo) => {
              o.set({ photos: { ...useOnboarding.getState().photos, [n.type]: photo } });
              setFixed((f) => [...f, n.type]);
            }}
          />
        );
      })}
    </Screen>
  );
}
