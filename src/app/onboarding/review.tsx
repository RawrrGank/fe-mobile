import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { ApplicationDocuments, TermsConsent } from "@/components/onboarding";
import { useApiQuery } from "@/hooks/use-api-query";
import { AppText, Button, Checkbox, Notice, Screen, ScreenTitle } from "@/components/ui";
import { BUSINESS_DOCUMENTS, businessTypeLabel, MONTHLY_TURNOVER_OPTIONS, PHOTO_SLOTS, photoTitle, scaleTitle } from "@/constants/onboarding";
import { CATEGORIES, DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { errorMessage } from "@/lib/errors";
import { formatPhone } from "@/lib/format";
import { legalConfig } from "@/lib/legal";
import { mdrScaleOf } from "@/lib/mdr";
import { stepRoute } from "@/lib/routing";
import { qrisDisplayNameSchema } from "@/lib/validation";
import { ApiError, useMock } from "@/services/http";
import { bankAccountError, documentTitles, isDocumentType, onboarding, photoTypes, type Summary } from "@/services/onboarding";
import { track } from "@/services/product-analytics";
import { useAuthStore, withSession } from "@/store/session-store";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts, radius } from "@/theme";

/** Step 10 — prototype `onb-sum`: "Periksa lagi data kamu". */
export default function ReviewStep() {
  return useMock ? <MockReview /> : <LiveReview />;
}

function MockReview() {
  const o = useOnboarding();
  useFocusEffect(useCallback(() => { useOnboarding.getState().set({ returnToReview: false }); }, []));
  const ownerName = useAuthStore((s) => s.user?.fullName);
  const [agree1, setAgree1] = useState(false);
  const [agree2, setAgree2] = useState(false);
  const [missing, setMissing] = useState<string[]>([]);
  const [tried, setTried] = useState(false);

  const info = o.businessInfo;
  const addr = o.address;
  const savedBusiness = o.application?.business;
  const displayNameQris = qrisDisplayNameSchema.safeParse(info?.displayNameQris ?? savedBusiness?.displayNameQris ?? info?.businessName).data;
  const turnover = MONTHLY_TURNOVER_OPTIONS.find(({ value }) => value === (info?.monthlyTurnover ?? savedBusiness?.monthlyTurnover));
  const cat = info?.categoryName ? { name: info.categoryName, mcc: info.categoryMcc } : CATEGORIES.find((c) => c.mcc === info?.categoryMcc);
  const uploaded = PHOTO_SLOTS.filter(({ type }) =>
    o.photos[type] || o.application?.documents?.some((doc) => doc.type === photoTypes[type]),
  ).map(({ type }) => photoTitle(type));

  // "Ubah" → open that step; after saving it comes back here (see useStepNav)
  const edit = (step: number) => {
    setMissing([]);
    o.set({ returnToReview: true });
    router.push(stepRoute(step));
  };

  const uploadedFiles = useRef<Partial<Record<keyof typeof o.photos, { uri: string; id: string }>>>({});
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (submitting.current) return;
    setTried(true);
    if (!agree1 || !agree2) return;
    if (o.photos.SUPPORTING_DOC) {
      edit(9);
      return;
    }
    submitting.current = true;
    setBusy(true);
    setMissing([]);
    try {
      const consent = { agreeTerms: agree1, agreeDataPrivacy: agree2 };
      const run = <T,>(request: (token: string) => Promise<T>) => request("");
      const draft = await run((token) => onboarding.save(token, {
        owner: {
          name: o.application?.owner?.name ?? o.ktp?.name ?? ownerName,
          nik: o.ownerDetails?.nik ?? o.ktp?.nik,
          address: o.ownerDetails?.address,
        },
        bankAccount: o.accountNumber
          ? { accountNumber: o.accountNumber, accountHolderName: o.application?.bankAccount?.accountHolderName ?? o.ktp?.name ?? ownerName }
          : undefined,
        business: info ? {
          businessName: info.businessName,
          displayNameQris,
          monthlyTurnover: info.monthlyTurnover,
          businessType: info.apiCategoryCode,
          city: addr?.apiCityCode,
          address: addr ? [addr.street, addr.village, addr.district, addr.city, addr.province, addr.postalCode].filter(Boolean).join(", ") : undefined,
          location: addr?.location,
          npwp: o.documentNumbers.NPWP === "" ? null : o.documentNumbers.NPWP,
          nib: o.documentNumbers.NIB === "" ? null : o.documentNumbers.NIB,
        } : undefined,
      }));
      const ktpPhoto = o.ktpPhoto;
      if (ktpPhoto && !o.photos.KTP && !draft.documents?.some((doc) => doc.type === "KTP")) {
        await run((token) => onboarding.upload(token, "KTP", ktpPhoto));
      }
      for (const { type } of PHOTO_SLOTS) {
        const apiType = photoTypes[type];
        const previous = draft.documents?.filter((doc) => doc.type === apiType) ?? [];
        const photo = o.photos[type];
        if (!photo) continue;
        const uploaded = uploadedFiles.current[type];
        if (uploaded?.uri !== photo.uri || !previous.some((doc) => doc.id === uploaded.id)) {
          const saved = await run((token) => onboarding.upload(token, apiType, photo));
          uploadedFiles.current[type] = { uri: photo.uri, id: saved.id };
        }
      }
      for (const { type } of BUSINESS_DOCUMENTS) {
        if (o.documentNumbers[type] !== "" || o.photos[type]) continue;
        const previous = draft.documents?.find((doc) => doc.type === type);
        if (previous) await run((token) => onboarding.remove(token, previous.id));
      }

      const summary = await run(onboarding.summary);
      if (!summary.complete) {
        const messages = summary.missing.map((item) => {
          const field = item.field?.split(".").at(-1)?.toUpperCase();
          const doc = PHOTO_SLOTS.find(({ type }) => photoTypes[type] === field);
          return doc ? `Lengkapi ${photoTitle(doc.type)} di langkah 9.` : item.message ?? item.field;
        }).filter((message): message is string => !!message);
        setMissing(messages.length ? messages : ["Periksa kembali data dan dokumen pengajuan."]);
        return;
      }
      const result = await run((token) => onboarding.submit(token, consent));
      track("onboarding_submitted", { kind: "first" });
      o.set({ application: result, status: "submitted", submittedAt: result.submittedAt ?? null, revisionNotes: [] });
      router.replace("/onboarding/status");
    } catch (error) {
      const title = error instanceof ApiError && error.code?.startsWith("BANK_ACCOUNT_")
        ? "Rekening pencairan perlu diperiksa"
        : "Gagal mengirim pendaftaran";
      Alert.alert(title, errorMessage(error));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      back
      step={10}
      footer={<>
        {tried && !(agree1 && agree2) ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Centang kedua persetujuan di atas dulu.</AppText> : null}
        <Button title="Kirim pendaftaran" disabled={busy} onPress={submit} testID="btn-submit-application" />
      </>}
    >
      <ScreenTitle title="Periksa lagi data kamu" subtitle="Ketuk Ubah untuk memperbaiki data. Setelah selesai, kamu kembali ke halaman ini." />
      {missing.length ? (
        <Notice tone="warn" title="Data pengajuan belum lengkap">
          {[...new Set(missing)].map((message) => <AppText key={message} variant="small">{message}</AppText>)}
        </Notice>
      ) : null}

      <SumCard title="Rekening & No. HP" onEdit={() => edit(1)}>
        <AppText style={styles.line}>
          {o.accountNumber ? `BNI ••${o.accountNumber.slice(-4)}` : "Rekening belum diisi"}
          {o.accountNumber && (useMock || o.holderNameMasked) ? ` · ${useMock ? DUMMY_ACCOUNT.holderName : o.holderNameMasked}` : ""}
        </AppText>
        <AppText style={styles.line}>
          +62 {formatPhone("0" + o.phone).slice(1)}
          {o.phoneUpdatedDigitally ? (
            <AppText style={[styles.line, { color: colors.success, fontFamily: fonts.semibold }]}> · diperbarui digital</AppText>
          ) : null}
        </AppText>
      </SumCard>
      <SumCard title="Akun login" onEdit={useMock ? () => edit(2) : undefined} lines={[o.email, "Password sudah dibuat"]} />
      <SumCard title="Jenis pengajuan & besaran" onEdit={() => edit(6)} lines={[`${o.submissionType ?? "-"} · ${scaleTitle(o.businessScale)}`]} />
      <SumCard
        title="Informasi usaha"
        onEdit={() => edit(7)}
        lines={[
          `${info?.businessName ?? "-"} · berdiri ${info?.yearEstablished ?? "-"}`,
          businessTypeLabel(info?.businessType),
          cat ? `${cat.name} (${cat.mcc})` : "-",
          ...(!useMock ? [
            displayNameQris ? `Nama QRIS · ${displayNameQris}` : "Nama tampilan QRIS belum diisi",
            turnover ? `Omzet per bulan · ${turnover.label}` : "Omzet per bulan belum dipilih",
          ] : []),
        ]}
      />
      <SumCard
        title="Alamat usaha"
        onEdit={() => edit(8)}
        lines={[
          ...(addr ? [addr.street, `${[addr.village, addr.district, addr.city, addr.province].join(", ")} ${addr.postalCode}`] : ["-"]),
          ...(!useMock ? [addr?.location || savedBusiness?.location ? "Titik lokasi sudah diisi" : "Titik lokasi usaha belum diisi"] : []),
        ]}
      />
      <SumCard title={useMock ? "Foto dokumen" : "Data pemilik dan dokumen"} onEdit={() => edit(9)} lines={[
        ...(!useMock ? [
          o.ownerDetails || (o.application?.owner?.nik && o.application.owner.address)
            ? "NIK dan alamat pemilik sudah diisi"
            : "Lengkapi NIK dan alamat pemilik",
        ] : []),
        uploaded.length ? uploaded.join(", ") : "-",
        ...(o.photos.SUPPORTING_DOC ? ["Pilih jenis lampiran sebelumnya di langkah 9."] : []),
      ]} />

      <TermsConsent checked={agree1} onChange={setAgree1}
        scale={mdrScaleOf({ turnover: turnover?.value, businessScale: o.businessScale })} />
      <Checkbox checked={agree2} onChange={setAgree2} label="Data yang saya isi benar dan saya izinkan BNI memverifikasinya." />
    </Screen>
  );
}

const loadSummary = () => withSession(onboarding.summary);

function LiveReview() {
  const { application, email, set } = useOnboarding();
  useFocusEffect(useCallback(() => { set({ returnToReview: false }); }, [set]));
  const checkSummary = useCallback(async () => {
    if (!application) {
      const saved = await withSession(onboarding.get);
      if (!useOnboarding.getState().application) set({ application: saved });
    }
    return loadSummary();
  }, [application, set]);
  const { value: summary, error: summaryError, retry } = useApiQuery(["onboarding", "summary", !!application], checkSummary);
  const [latestSummary, setLatestSummary] = useState<Summary>();
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeDataPrivacy, setAgreeDataPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bankIssue, setBankIssue] = useState(false);
  const submitting = useRef(false);
  const [tried, setTried] = useState(false);
  const current = latestSummary ?? summary;
  const business = application?.business;
  const edit = (route: "/onboarding/business-info" | "/onboarding/address" | "/onboarding/photos" | "/onboarding/application-details") => {
    setLatestSummary(undefined);
    set({ returnToReview: true });
    router.push(route);
  };

  const submit = async () => {
    if (submitting.current) return;
    setTried(true);
    if (!current?.complete || !agreeTerms || !agreeDataPrivacy) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    setBankIssue(false);
    try {
      const result = await loadSummary();
      setLatestSummary(result);
      if (!result.complete) return;
      // TODO(BE): validasi versi syarat dan privasi dengan dokumen legal yang disetujui PM (EXPO_PUBLIC_TERMS_VERSION).
      const submitted = await withSession((token) => onboarding.submit(token, { agreeTerms, agreeDataPrivacy, termsVersion: legalConfig().termsVersion }));
      track("onboarding_submitted", { kind: "first" });
      set({ application: submitted, returnToReview: false });
      router.dismissTo("/onboarding/status");
    } catch (failure) {
      const message = failure instanceof ApiError ? bankAccountError(failure.code) : undefined;
      setBankIssue(!!message);
      setError(message ?? errorMessage(failure));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen back={() => router.canGoBack() ? router.back() : router.replace("/onboarding/status")} step={10}
      footer={<>
        {tried && current && !current.complete ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Lengkapi dulu data yang ditandai di atas.</AppText> : null}
        {tried && !(agreeTerms && agreeDataPrivacy) ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Centang kedua persetujuan di atas dulu.</AppText> : null}
        <Button title="Kirim pendaftaran" loading={busy} disabled={!current} onPress={submit} testID="btn-submit-application" />
      </>}>
      <ScreenTitle title="Periksa lagi data kamu" subtitle={email || undefined} />
      {summaryError ? <Notice tone="err" title="Gagal memeriksa kelengkapan">
        <AppText>{summaryError}</AppText><Button title="Coba lagi" variant="link" onPress={retry} />
      </Notice> : !current ? <AppText>Memeriksa kelengkapan…</AppText> : null}
      {current && !current.complete ? <Notice tone="warn" title="Lengkapi data pengajuan">
        {current.missing.map(({ section, field, message }, index) => {
          const key = field?.includes(".") ? field : [section, field].filter(Boolean).join(".");
          const type = field?.split(".").at(-1)?.toUpperCase() ?? "";
          const document = isDocumentType(type) ? documentTitles[type] : undefined;
          const target = document || /documents?|npwp|nib/i.test(key) ? "/onboarding/photos"
            : /^business\.(city|address|location)/.test(key) ? "/onboarding/address"
            : /^business\./.test(key) ? "/onboarding/business-info" : "/onboarding/application-details";
          return <Button key={`${key}-${index}`} title={document ? `Lengkapi ${document}` : message ?? field ?? "Lengkapi data"}
            variant="link" onPress={() => edit(target)} />;
        })}
      </Notice> : null}
      {error ? <Notice tone="err" title={bankIssue ? "Rekening pencairan perlu diperiksa" : "Gagal mengirim pendaftaran"}>
        <AppText>{error}</AppText>
        {bankIssue ? <Button title="Periksa rekening" variant="link" onPress={() => edit("/onboarding/application-details")} /> : null}
      </Notice> : null}
      <SumCard title="Pemilik dan rekening pencairan" onEdit={() => edit("/onboarding/application-details")} lines={[
        application?.owner?.name ?? "Data sesuai KTP belum diisi",
        application?.bankAccount?.accountNumber ? `BNI wondr ••${application.bankAccount.accountNumber.slice(-4)}` : "Rekening belum diisi",
        application?.bankAccount?.accountHolderName ?? "",
      ].filter(Boolean)} />
      <SumCard title="Informasi usaha" onEdit={() => edit("/onboarding/business-info")} lines={[
        business?.businessName ?? "Nama usaha belum diisi", business?.displayNameQris ?? "",
        MONTHLY_TURNOVER_OPTIONS.find(({ value }) => value === business?.monthlyTurnover)?.label ?? "",
      ].filter(Boolean)} />
      <SumCard title="Alamat usaha" onEdit={() => edit("/onboarding/address")} lines={[business?.address ?? "Alamat belum diisi"]} />
      <SumCard title="Berkas KYC dan KYB" onEdit={() => edit("/onboarding/photos")}>
        <ApplicationDocuments documents={application?.documents ?? []} />
      </SumCard>
      <TermsConsent checked={agreeTerms} onChange={setAgreeTerms} scale={mdrScaleOf({ turnover: business?.monthlyTurnover })} />
      <Checkbox checked={agreeDataPrivacy} onChange={setAgreeDataPrivacy} label="Saya menyetujui pengolahan data pribadi untuk verifikasi pengajuan." />
    </Screen>
  );
}

function SumCard({ title, lines, children, onEdit }: { title: string; lines?: string[]; children?: ReactNode; onEdit?: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{title}</AppText>
        {onEdit ? <Button title="Ubah" variant="link" onPress={onEdit} /> : null}
      </View>
      {children ??
        lines?.map((l, i) => (
          <AppText key={i} style={styles.line}>
            {l}
          </AppText>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#E3EBEA", borderRadius: radius.lg - 2, paddingVertical: 8, paddingHorizontal: 14, gap: 2 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  line: { fontSize: 13, lineHeight: 19, color: colors.muted },
});
