import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, View } from "react-native";

import { PhotoCard } from "@/components/onboarding/photo-card";
import { AppText, Button, Notice, Screen, ScreenTitle } from "@/components/ui";
import { PHOTO_SLOTS } from "@/constants/onboarding";
import { useMock } from "@/services/http";
import { onboarding, photoTypes } from "@/services/onboarding";
import { withSession } from "@/store/session-store";
import { useOnboarding } from "@/store/onboarding-store";
import type { DocumentType } from "@/types";

/** Prototype `onb-revisi`: only the photos BNI flagged, then "Kirim ulang". */
export default function RevisionScreen() {
  const o = useOnboarding();
  const [fixed, setFixed] = useState<DocumentType[]>([]);
  const allFixed = o.revisionNotes.every((n) => fixed.includes(n.type));

  const submitting = useRef(false);
  const staged = useRef<Partial<Record<DocumentType, { uri: string; id: string }>>>({});
  const [busy, setBusy] = useState(false);
  const resubmit = async () => {
    if (submitting.current || !allFixed || !o.revisionNotes.length) return;
    submitting.current = true;
    setBusy(true);
    try {
      const run = <T,>(request: (token: string) => Promise<T>) =>
        useMock ? request("") : withSession(request);
      const application = await run(onboarding.get);
      if (application.status !== "NEED_REVISION") throw new Error("Status pengajuan sudah berubah.");
      const consent = application.consents;
      if (!consent?.agreeTerms || !consent.agreeDataPrivacy) {
        throw new Error("Persetujuan pengajuan sebelumnya belum tersedia.");
      }
      for (const note of o.revisionNotes) {
        const photo = o.photos[note.type];
        const type = photoTypes[note.type];
        if (!photo || !type) throw new Error("Foto revisi belum lengkap.");
        const docs = application.documents?.filter((doc) => doc.type === type) ?? [];
        let upload = staged.current[note.type];
        if (upload?.uri !== photo.uri || !docs.some((doc) => doc.id === upload?.id)) {
          const saved = await run((token) => onboarding.upload(token, type, photo));
          upload = { uri: photo.uri, id: saved.id };
          staged.current[note.type] = upload;
        }
        // TODO(BE): konfirmasi apakah unggahan tipe sama mengganti dokumen lama otomatis.
        for (const previous of docs) {
          if (previous.id !== upload.id && previous.reviewStatus === "INVALID") {
            await run((token) => onboarding.remove(token, previous.id));
          }
        }
      }
      const summary = await run(onboarding.summary);
      if (!summary.complete) throw new Error("Data atau dokumen pengajuan masih belum lengkap.");
      const result = await run((token) => onboarding.submit(token, {
        agreeTerms: consent.agreeTerms,
        agreeDataPrivacy: consent.agreeDataPrivacy,
        termsVersion: consent.termsVersion ?? undefined,
        privacyVersion: consent.privacyVersion ?? undefined,
      }));
      o.set({ status: "submitted", submittedAt: result.submittedAt ?? null, revisionNotes: [] });
      router.replace("/onboarding/status");
    } catch (error) {
      Alert.alert("Gagal mengirim ulang", (error as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen headerRight={<View />} footer={<Button title="Kirim ulang" disabled={busy || !allFixed || !o.revisionNotes.length} onPress={resubmit} testID="btn-resubmit" />}>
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
