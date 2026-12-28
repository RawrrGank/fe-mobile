import { router } from "expo-router";
import { useRef, useState } from "react";
import { Alert, View } from "react-native";

import { ApplicationDocuments, ApplicationFields, applicationPatch, draftValues, isApplicationField, PhotoCard, TermsConsent, type ApplicationField } from "@/components/onboarding";
import { AppText, Button, Checkbox, Notice, Screen, ScreenTitle } from "@/components/ui";
import { colors } from "@/theme";
import { useApiQuery } from "@/hooks/use-api-query";
import { errorMessage } from "@/lib/errors";
import { dateLong, timeWib } from "@/lib/format";
import { legalConfig } from "@/lib/legal";
import { mdrScaleOf } from "@/lib/mdr";
import { PHOTO_SLOTS } from "@/constants/onboarding";
import { ApiError, useMock } from "@/services/http";
import { applicationFieldErrors, bankAccountError, onboarding, photoTypes, type Application } from "@/services/onboarding";
import { track } from "@/services/product-analytics";
import { withSession } from "@/store/session-store";
import { useOnboarding } from "@/store/onboarding-store";
import type { DocumentType, MonthlyTurnover, Photo } from "@/types";

/** Prototype `onb-revisi`: only the photos BNI flagged, then "Kirim ulang". */
const loadApplication = () => withSession(onboarding.get);

export default function RevisionScreen() {
  return useMock ? <MockRevision /> : <LiveRevision />;
}

function LiveRevision() {
  const { value: application, error, retry } = useApiQuery(["onboarding", "application"], loadApplication);
  if (application?.status === "NEED_REVISION") return <RevisionForm application={application} />;

  return <Screen back title="Revisi pengajuan">
    {error ? <Notice tone="err">{error}</Notice> : <AppText>{application ? "Status pengajuan sudah berubah." : "Memuat data revisi…"}</AppText>}
    {error ? <Button title="Coba lagi" variant="link" onPress={retry} /> : null}
    {application ? <Button title="Lihat status" onPress={() => router.dismissTo("/onboarding/status")} /> : null}
  </Screen>;
}

function RevisionForm({ application }: { application: Application }) {
  const flagged = application.revisionFields ?? [];
  const fields = flagged.filter(isApplicationField);
  const slots = PHOTO_SLOTS.filter(({ type }) => flagged.includes(`documents.${photoTypes[type]}`) ||
    (!flagged.length && application.documents?.some((doc) => doc.type === photoTypes[type] && doc.reviewStatus === "INVALID")));
  const previous = draftValues(application);
  const [values, setValues] = useState(previous);
  const [errors, setErrors] = useState<Partial<Record<ApplicationField, string>>>({});
  const [photos, setPhotos] = useState<Partial<Record<DocumentType, Photo>>>({});
  const staged = useRef<Partial<Record<DocumentType, { uri: string; id: string }>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);
  const [tried, setTried] = useState(false);
  const [agree, setAgree] = useState({ agreeTerms: !!application.consents?.agreeTerms, agreeDataPrivacy: !!application.consents?.agreeDataPrivacy });

  const submit = async () => {
    if (saving.current) return;
    setTried(true);
    if (!agree.agreeTerms || !agree.agreeDataPrivacy) return;
    const current = applicationPatch(fields, values, previous);
    setErrors(current.errors);
    if (Object.keys(current.errors).length) return;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      const fresh = await loadApplication();
      if (fresh.status !== "NEED_REVISION") throw new Error("Status pengajuan sudah berubah. Periksa halaman status.");
      const patch = applicationPatch(fields, values, draftValues(fresh)).draft;
      if (Object.keys(patch).length) await withSession((token) => onboarding.save(token, patch));
      for (const { type, title } of slots) {
        const photo = photos[type];
        const document = fresh.documents?.find((doc) => doc.type === photoTypes[type]);
        if (!photo) {
          if (document?.reviewStatus === "PENDING") continue;
          throw new Error(`Unggah pengganti untuk ${title}.`);
        }
        const upload = staged.current[type];
        if (upload?.uri === photo.uri && upload.id === document?.id) continue;
        const saved = await withSession((token) => onboarding.upload(token, photoTypes[type], photo));
        staged.current[type] = { uri: photo.uri, id: saved.id };
      }
      const summary = await withSession(onboarding.summary);
      if (!summary.complete) throw new Error(summary.missing.map((item) => item.message ?? item.field).filter(Boolean).join("\n") || "Data revisi belum lengkap.");
      const result = await withSession((token) => onboarding.submit(token, {
        ...agree,
        // Persetujuan lama tetap memakai versi yang dulu disetujui; yang baru dicentang memakai versi sekarang.
        termsVersion: application.consents?.agreeTerms ? fresh.consents?.termsVersion ?? undefined : legalConfig().termsVersion,
        privacyVersion: fresh.consents?.privacyVersion ?? undefined,
      }));
      track("onboarding_submitted", { kind: "revision" });
      useOnboarding.getState().set({ application: result });
      router.dismissTo("/onboarding/status");
    } catch (failure) {
      const serverFields = applicationFieldErrors(failure);
      const inline = Object.fromEntries(fields.flatMap((field) => serverFields[field] ? [[field, serverFields[field]]] : []));
      setErrors(inline);
      if (Object.keys(inline).length) return;
      setError((failure instanceof ApiError ? bankAccountError(failure.code) : undefined) ?? errorMessage(failure));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const supported = fields.length || slots.length;
  return <Screen back title="Revisi pengajuan" footer={supported ? (
    <>
      {tried && !(agree.agreeTerms && agree.agreeDataPrivacy) ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Centang persetujuan yang belum dicentang dulu.</AppText> : null}
      <Button title="Kirim ulang" loading={busy} onPress={submit} />
    </>
  ) : undefined}>
    <ScreenTitle title="Perbaiki data dan berkas yang diminta" subtitle={application.revisionDeadline
      ? `Batas revisi ${dateLong(application.revisionDeadline, "Asia/Jakarta")} · ${timeWib(application.revisionDeadline)} WIB` : undefined} />
    {application.statusHistory?.findLast((event) => event.status === "NEED_REVISION")?.note ? (
      <Notice tone="warn">{application.statusHistory.findLast((event) => event.status === "NEED_REVISION")?.note}</Notice>
    ) : null}
    {!supported ? <Notice tone="warn">Daftar bagian yang perlu direvisi belum tersedia. Periksa halaman status untuk pembaruan.</Notice> : null}
    <ApplicationFields fields={fields} values={values} errors={errors} disabled={busy}
      onChange={(field, value) => {
        setValues((before) => ({ ...before, [field]: value }));
        setErrors((before) => ({ ...before, [field]: undefined }));
        // Tarif ikut omzet, jadi persetujuan yang baru dicentang perlu diulang.
        if (field === "business.monthlyTurnover" && !application.consents?.agreeTerms) setAgree((before) => ({ ...before, agreeTerms: false }));
      }} />
    {slots.map(({ type, title, hint, showExamples }) => {
      const document = application.documents?.find((entry) => entry.type === photoTypes[type]);
      return <PhotoCard key={type} title={title} hint={hint} showExamples={showExamples} useFrontCamera={type === "SELFIE_KTP"}
        photo={photos[type]} disabled={busy} onChange={(photo) => setPhotos((before) => ({ ...before, [type]: photo }))} testKey={type}>
        {document?.reviewNote ? <Notice tone={photos[type] ? "info" : "warn"}>{document.reviewNote}</Notice> : null}
        {document ? <ApplicationDocuments documents={[document]} /> : null}
      </PhotoCard>;
    })}
    {!application.consents?.agreeTerms && supported ? <TermsConsent checked={agree.agreeTerms} disabled={busy}
      scale={mdrScaleOf({ turnover: values["business.monthlyTurnover"] as MonthlyTurnover })}
      onChange={(agreeTerms) => setAgree((before) => ({ ...before, agreeTerms }))} /> : null}
    {!application.consents?.agreeDataPrivacy && supported ? <Checkbox checked={agree.agreeDataPrivacy}
      onChange={(agreeDataPrivacy) => setAgree((before) => ({ ...before, agreeDataPrivacy }))} label="Saya menyetujui pengolahan data pribadi untuk verifikasi." /> : null}
    {error ? <Notice tone="err" title="Gagal mengirim revisi">{error}</Notice> : null}
  </Screen>;
}

function MockRevision() {
  const o = useOnboarding();
  const [fixed, setFixed] = useState<DocumentType[]>([]);
  const allFixed = o.revisionNotes.every((n) => fixed.includes(n.type));

  const submitting = useRef(false);
  const [triedPhotos, setTriedPhotos] = useState(false);
  const staged = useRef<Partial<Record<DocumentType, { uri: string; id: string }>>>({});
  const [busy, setBusy] = useState(false);
  const resubmit = async () => {
    if (submitting.current || !o.revisionNotes.length) return;
    setTriedPhotos(true);
    if (!allFixed) return;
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
        if (!photo) throw new Error("Foto revisi belum lengkap.");
        const docs = application.documents?.filter((doc) => doc.type === type) ?? [];
        const upload = staged.current[note.type];
        if (upload?.uri !== photo.uri || !docs.some((doc) => doc.id === upload.id)) {
          const saved = await run((token) => onboarding.upload(token, type, photo));
          staged.current[note.type] = { uri: photo.uri, id: saved.id };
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
      track("onboarding_submitted", { kind: "revision" });
      o.set({ application: result, status: "submitted", submittedAt: result.submittedAt ?? null, revisionNotes: [] });
      router.dismissTo("/onboarding/status");
    } catch (error) {
      Alert.alert("Gagal mengirim ulang", (error as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen headerRight={<View />} footer={<>
      {triedPhotos && !allFixed ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Unggah ulang semua foto yang diminta dulu.</AppText> : null}
      <Button title="Kirim ulang" disabled={busy || !o.revisionNotes.length} onPress={resubmit} testID="btn-resubmit" />
    </>}>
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
            useFrontCamera={n.type === "SELFIE_KTP"}
            showExamples={slot?.showExamples ?? false}
            photo={o.photos[n.type]}
            fixRequired={!fixed.includes(n.type)}
            onChange={(photo) => {
              o.set({ photos: { ...useOnboarding.getState().photos, [n.type]: photo } });
              setFixed((f) => [...f, n.type]);
            }}
          />
        );
      })}
    </Screen>
  );
}
