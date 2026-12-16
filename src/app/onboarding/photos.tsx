import { useState } from "react";

import { ApplicationDocuments, PhotoCard } from "@/components/onboarding";
import { AppText, Button, Notice, Screen, ScreenTitle, TextField } from "@/components/ui";
import { BUSINESS_DOCUMENTS, PHOTO_SLOTS } from "@/constants/onboarding";
import { useApplicationDraft } from "@/hooks/use-application-draft";
import { onboarding, photoTypes, type ApiDocumentType } from "@/services/onboarding";
import { useStepNav } from "@/hooks/use-step-nav";
import { onlyDigits } from "@/lib/format";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { withSession } from "@/store/session-store";
import type { BusinessDocumentType, DocumentType, Photo } from "@/types";

const REQUIRED_MSG: Record<string, string> = {
  STOREFRONT: "Foto lokasi usaha wajib",
  PRODUCT_ACTIVITY: "Foto contoh produk wajib",
};

/** Step 9 — prototype `onb-foto`: lokasi usaha (with examples), contoh produk, dokumen pendukung (opsional). */
export default function PhotosStep() {
  const application = useOnboarding((s) => s.application);
  const ktp = useOnboarding((s) => s.ktpPhoto);
  const draft = useApplicationDraft();
  const photos = useOnboarding((s) => s.photos);
  const documentNumbers = useOnboarding((s) => s.documentNumbers);
  const set = useOnboarding((s) => s.set);
  const { next, fromReview } = useStepNav();
  const [tried, setTried] = useState(false);
  const slots = PHOTO_SLOTS.filter((slot) => !useMock || !slot.liveOnly);

  const existing = (type: ApiDocumentType) => application?.documents?.find((doc) => doc.type === type);
  const selectedPhoto = (type: DocumentType) => photos[type] ?? (type === "KTP" ? ktp ?? undefined : undefined);
  const validAttachment = (type: DocumentType) => selectedPhoto(type) || (!useMock && !!existing(photoTypes[type]));
  const numbers = useMock ? documentNumbers : {
    NPWP: documentNumbers.NPWP ?? application?.business?.npwp ?? "",
    NIB: documentNumbers.NIB ?? application?.business?.nib ?? "",
  };
  const invalidNumbers = new Set(BUSINESS_DOCUMENTS.filter(({ type, digits }) => {
    const length = numbers[type]?.length ?? 0;
    return (length > 0 || !!photos[type]) && !digits.includes(length);
  }).map(({ type }) => type));
  const missingPhotos = new Set<DocumentType>(slots.filter(({ required, type }) =>
    (required || (type === "NPWP" || type === "NIB") && !!numbers[type]) && !validAttachment(type),
  ).map(({ type }) => type));

  function updatePhoto(type: DocumentType, photo?: Photo) {
    set({ photos: { ...useOnboarding.getState().photos, [type]: photo } });
  }

  function resolveLegacyPhoto(type?: BusinessDocumentType) {
    const { SUPPORTING_DOC, ...current } = useOnboarding.getState().photos;
    if (type && SUPPORTING_DOC && !current[type]) current[type] = SUPPORTING_DOC;
    set({ photos: current });
  }

  const submit = async () => {
    setTried(true);
    if (missingPhotos.size || invalidNumbers.size || photos.SUPPORTING_DOC) return;
    if (useMock) {
      next(10);
      return;
    }
    const saved = await draft.save({ business: { npwp: numbers.NPWP || null, nib: numbers.NIB || null } }, async (current) => {
      let documents = current.documents ?? [];
      for (const { type } of slots) {
        const photo = selectedPhoto(type);
        if (!photo) continue;
        const apiType = photoTypes[type];
        const document = await withSession((token) => onboarding.upload(token, apiType, photo));
        documents = [...documents.filter((entry) => entry.type !== apiType), document];
        set({ application: { ...current, documents } });
        updatePhoto(type);
        if (type === "KTP") set({ ktpPhoto: null });
      }
      for (const { type } of BUSINESS_DOCUMENTS) {
        const prev = documents.find((doc) => doc.type === type);
        if (numbers[type] || !prev) continue;
        await withSession((token) => onboarding.remove(token, prev.id));
        documents = documents.filter((doc) => doc.id !== prev.id);
        set({ application: { ...current, documents } });
      }
      return { ...current, documents };
    });
    if (saved) next(10);
  };

  return (
    <Screen back step={9} footer={<Button title={fromReview ? "Simpan" : "Lanjut"} loading={draft.busy} onPress={submit} testID="btn-next" />}>
      <ScreenTitle
        title="Ambil foto dokumen pendaftaran"
        subtitle={useMock ? "Siapkan foto lokasi dan contoh produk. Tambahkan NPWP atau NIB jika ada." : "Gunakan data dan foto KTP pemilik usaha."}
      />
      {photos.SUPPORTING_DOC ? (
        <Notice tone="warn" title="Pilih jenis lampiran sebelumnya">
          <AppText variant="small">{photos.SUPPORTING_DOC.fileName}</AppText>
          {BUSINESS_DOCUMENTS.filter(({ type }) => !photos[type]).map(({ type }) => (
            <Button key={type} title={`Pakai sebagai ${type}`} variant="link" onPress={() => resolveLegacyPhoto(type)} />
          ))}
          <Button title="Hapus lampiran sebelumnya" variant="link" onPress={() => resolveLegacyPhoto()} />
        </Notice>
      ) : null}
      {slots.map((slot) => {
        const { type } = slot;
        const document = BUSINESS_DOCUMENTS.find((item) => item.type === type);
        return (
          <PhotoCard
            disabled={draft.busy}
            key={type}
            testKey={type}
            title={slot.title}
            hint={slot.hint}
            useFrontCamera={type === "SELFIE_KTP"}
            showExamples={slot.showExamples}
            photo={selectedPhoto(type)}
            error={tried && missingPhotos.has(type) ? REQUIRED_MSG[type] ?? `Lengkapi berkas ${slot.title}.` : undefined}
            onChange={(photo) => updatePhoto(type, photo)}
            onRemove={document ? () => updatePhoto(type) : undefined}
          >
            {!useMock && existing(photoTypes[type]) ? <ApplicationDocuments documents={application?.documents?.filter((entry) => entry.type === photoTypes[type]) ?? []} /> : null}
            {document ? (
              <TextField
                label={`Nomor ${type}`}
                value={numbers[document.type] ?? ""}
                onChangeText={(text) => set({
                  documentNumbers: { ...useOnboarding.getState().documentNumbers, [document.type]: onlyDigits(text) },
                })}
                disabled={draft.busy}
                keyboardType="number-pad"
                maxLength={Math.max(...document.digits)}
                error={tried && invalidNumbers.has(document.type)
                  ? `Masukkan ${document.digits.join(" atau ")} digit nomor ${type}.`
                  : undefined}
              />
            ) : null}
          </PhotoCard>
        );
      })}
      {draft.error ? <Notice tone="err">{draft.error}</Notice> : null}
    </Screen>
  );
}
