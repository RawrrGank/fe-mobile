import { router } from "expo-router";
import { useState } from "react";

import { ApplicationFields, applicationPatch, draftValues, identityFields, type ApplicationField } from "@/components/onboarding";
import { Button, Notice, Screen, ScreenTitle } from "@/components/ui";
import { useApplicationDraft } from "@/hooks/use-application-draft";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";
import { useAuthStore } from "@/store/session-store";

export default function ApplicationDetails() {
  const o = useOnboarding();
  const owner = useAuthStore((s) => s.user?.fullName);
  const previous = draftValues(o.application ?? {});
  const [values, setValues] = useState(() => ({
    ...previous,
    "owner.name": previous["owner.name"] ?? owner ?? "",
    "bankAccount.accountNumber": previous["bankAccount.accountNumber"] ?? o.accountNumber,
    "bankAccount.accountHolderName": previous["bankAccount.accountHolderName"] ?? owner ?? "",
  }));
  const [errors, setErrors] = useState<Partial<Record<ApplicationField, string>>>({});
  const { save, busy, error, fields, clearField } = useApplicationDraft();

  const submit = async () => {
    const result = applicationPatch(identityFields, values, previous);
    setErrors(result.errors);
    if (Object.keys(result.errors).length) return;
    if (await save(result.draft)) {
      if (useMock) o.set({ accountNumber: values["bankAccount.accountNumber"].trim() });
      if (o.returnToReview) {
        o.set({ returnToReview: false });
        router.dismissTo("/onboarding/review");
      } else {
        router.replace("/onboarding/business-info");
      }
    }
  };

  return (
    <Screen back title="Data pengajuan" footer={<Button title="Simpan" loading={busy} onPress={submit} />}>
      <ScreenTitle title="Data pemilik dan usaha" subtitle="Isi data sesuai KTP dan rekening BNI wondr yang akan menerima dana." />
      <ApplicationFields fields={identityFields} values={values} errors={{ ...fields, ...errors }} disabled={busy}
        onChange={(key, value) => {
          clearField(key);
          setValues((current) => ({ ...current, [key]: value }));
          setErrors((current) => ({ ...current, [key]: undefined }));
        }} />
      {error && !identityFields.some((field) => fields[field]) ? <Notice tone="err" title="Gagal menyimpan data">{error}</Notice> : null}
    </Screen>
  );
}
