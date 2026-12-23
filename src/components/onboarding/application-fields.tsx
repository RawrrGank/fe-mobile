
import { Button, Notice, SelectField, TextField } from "@/components/ui";
import { MONTHLY_TURNOVER_OPTIONS } from "@/constants/onboarding";
import { parseBusinessLocation, qrisDisplayNameSchema } from "@/lib/validation";
import { useCategories, useCities } from "@/hooks/use-reference";
import type { Draft } from "@/services/onboarding";

const labels = {
  "owner.name": "Nama sesuai KTP",
  "owner.nik": "NIK",
  "owner.address": "Alamat sesuai KTP",
  "business.businessName": "Nama usaha",
  "business.displayNameQris": "Nama tampilan QRIS",
  "business.businessType": "Kategori usaha",
  "business.city": "Kota/kabupaten usaha",
  "business.address": "Alamat usaha",
  "business.location": "Koordinat lokasi usaha",
  "business.monthlyTurnover": "Omzet per bulan",
  "business.npwp": "Nomor NPWP",
  "business.nib": "Nomor NIB",
  "bankAccount.accountNumber": "Nomor rekening pencairan",
  "bankAccount.accountHolderName": "Nama pemilik rekening",
};
export type ApplicationField = keyof typeof labels;
type FieldValues = Partial<Record<ApplicationField, string>>;

export const identityFields = [
  "owner.name", "owner.nik", "owner.address", "bankAccount.accountNumber", "bankAccount.accountHolderName",
] as const satisfies readonly ApplicationField[];

export function isApplicationField(field: string): field is ApplicationField {
  return Object.hasOwn(labels, field);
}

export function draftValues(draft: Draft): FieldValues {
  const location = draft.business?.location;
  const values = Object.entries(draft).flatMap(([section, group]) =>
    Object.entries(group ?? {}).filter(([, value]) => typeof value === "string")
      .map(([key, value]) => [`${section}.${key}`, value])
  );
  return { ...Object.fromEntries(values), "business.location": location ? `${location.lat}, ${location.lng}` : "" };
}

export function applicationPatch(fields: readonly ApplicationField[], values: FieldValues, previous: FieldValues = {}) {
  const errors: FieldValues = {};
  const draft: Draft = {};
  for (const field of fields) {
    const existing = previous[field];
    const value = values[field]?.trim() ?? "";
    if (field === "owner.nik" && value === existing && value.includes("*")) continue;
    if (field === "bankAccount.accountNumber" && value === existing && value.includes("*")) continue;
    switch (field) {
      case "owner.nik":
        if (!/^\d{16}$/.test(value)) errors[field] = "Masukkan 16 digit NIK.";
        break;
      case "bankAccount.accountNumber":
        if (!/^\d{6,20}$/.test(value)) errors[field] = "Masukkan 6 sampai 20 digit rekening.";
        break;
      case "business.displayNameQris":
        if (!qrisDisplayNameSchema.safeParse(value).success) errors[field] = "Maksimal 25 karakter. Gunakan huruf, angka, spasi, titik, koma, atau tanda hubung.";
        break;
      case "business.location": {
        const location = parseBusinessLocation(value);
        if (!location) errors[field] = "Masukkan lintang dan bujur yang valid, dipisahkan koma.";
        else if (value !== existing) draft.business = { ...draft.business, location };
        continue;
      }
      case "business.npwp":
        if (value && !/^\d{15,16}$/.test(value)) errors[field] = "Masukkan 15 atau 16 digit NPWP.";
        break;
      case "business.nib":
        if (value && !/^\d{13}$/.test(value)) errors[field] = "Masukkan 13 digit NIB.";
        break;
      default:
        if (!value) errors[field] = "Wajib diisi.";
    }
    if (errors[field] || value === existing) continue;
    const [section, key] = field.split(".") as [keyof Draft, string];
    draft[section] = { ...draft[section], [key]: value || null };
  }
  return { draft, errors };
}

export function ApplicationFields({ fields, values, errors, onChange, disabled }: {
  fields: readonly ApplicationField[];
  values: FieldValues;
  errors: FieldValues;
  onChange: (field: ApplicationField, value: string) => void;
  disabled?: boolean;
}) {
  const needsTypes = fields.includes("business.businessType");
  const needsCities = fields.includes("business.city");
  const categories = useCategories(needsTypes);
  const cityCatalog = useCities(needsCities);
  const toOptions = (list?: { code: string; name: string }[]) => (list ?? []).map(({ code, name }) => ({ value: code, label: name }));
  const types = toOptions(categories.value);
  const cities = toOptions(cityCatalog.value);
  const referenceError = (needsTypes && categories.error) || (needsCities && cityCatalog.error);

  return <>
    {referenceError ? (
      <Notice tone="err" title={referenceError}>
        <Button title="Coba lagi" variant="link" onPress={() => { if (categories.error) categories.retry(); if (cityCatalog.error) cityCatalog.retry(); }} />
      </Notice>
    ) : null}
    {fields.map((field) => {
      const options = field === "business.monthlyTurnover" ? MONTHLY_TURNOVER_OPTIONS
        : field === "business.businessType" ? types : field === "business.city" ? cities : undefined;
      const value = values[field] ?? "";
      if (options) return <SelectField key={field} label={labels[field]} options={options} value={value}
        error={errors[field]} onChange={(next) => onChange(field, next)} disabled={disabled || !options.length} />;
      const numeric = field === "owner.nik" || field === "bankAccount.accountNumber" || field === "business.nib" || field === "business.npwp";
      return <TextField key={field} label={labels[field]} value={value} error={errors[field]}
        placeholder={field === "business.location" ? "-6.1754, 106.8272" : undefined}
        hint={field === "business.location" ? "Salin lintang dan bujur lokasi usaha dari aplikasi peta." : undefined}
        keyboardType={numeric ? "number-pad" : "default"}
        disabled={disabled} onChangeText={(next) => onChange(field, numeric ? next.replace(/\D/g, "") : next)} />;
    })}
  </>;
}
