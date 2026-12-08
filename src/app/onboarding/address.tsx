import { useState } from "react";

import { Button, Checkbox, Screen, ScreenTitle, SelectField, TextField } from "@/components/ui";
import { DUMMY_ACCOUNT, REGIONS } from "@/data/dummy";
import { useStepNav } from "@/hooks/use-step-nav";
import { onlyDigits } from "@/lib/format";
import { addressSchema, type AddressForm } from "@/lib/validation";
import { useOnboarding } from "@/store/onboarding-store";

/** Step 8 — prototype `onb-alamat`. */
export default function AddressStep() {
  const stored = useOnboarding((s) => s.address);
  const storedUseKtp = useOnboarding((s) => s.useKtpAddress);
  const set = useOnboarding((s) => s.set);
  const { next, fromReview } = useStepNav();

  const [f, setF] = useState<AddressForm>({
    useKtpAddress: storedUseKtp,
    street: stored?.street ?? "",
    province: stored?.province ?? "",
    city: stored?.city ?? "",
    district: stored?.district ?? "",
    village: stored?.village ?? "",
    postalCode: stored?.postalCode ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof AddressForm, string>>>({});
  const update = (p: Partial<AddressForm>) => {
    setF((o) => ({ ...o, ...p }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(p).map((k) => [k, undefined])) }));
  };

  // TODO(integrasi): daftar provinsi/kota/kecamatan/kelurahan dari backend. Sementara pakai data dummy.
  const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  // TODO(integrasi): alamat KTP diambil dari data rekening.
  const toggleKtp = (v: boolean) => update(v ? { useKtpAddress: true, ...DUMMY_ACCOUNT.ktpAddress } : { useKtpAddress: false });

  const submit = () => {
    const r = addressSchema.safeParse(f);
    if (!r.success) {
      const fe = r.error.flatten().fieldErrors;
      return setErrors(Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v?.[0]])));
    }
    const { useKtpAddress, ...address } = r.data;
    set({ useKtpAddress, address });
    next(9);
  };

  return (
    <Screen back step={8} footer={<Button title={fromReview ? "Simpan" : "Lanjut"} onPress={submit} testID="btn-next" />}>
      <ScreenTitle title="Isi alamat usaha kamu" subtitle="Pastiin data yang kamu masukin udah sesuai." />

      <Checkbox checked={f.useKtpAddress} onChange={toggleKtp} label="Gunakan alamat KTP untuk alamat usaha" />
      <TextField
        label="Alamat toko/usaha"
        value={f.street}
        onChangeText={(street) => update({ street })}
        error={errors.street}
        placeholder="Nama jalan, nomor, RT/RW"
        maxLength={120}
      />
      <SelectField label="Provinsi" value={f.province} options={opts(REGIONS.province)} onChange={(province) => update({ province })} error={errors.province} />
      <SelectField label="Kota" value={f.city} options={opts(REGIONS.city)} onChange={(city) => update({ city })} error={errors.city} />
      <SelectField label="Kecamatan" value={f.district} options={opts(REGIONS.district)} onChange={(district) => update({ district })} error={errors.district} />
      <SelectField label="Kelurahan" value={f.village} options={opts(REGIONS.village)} onChange={(village) => update({ village })} error={errors.village} />
      <TextField
        label="Kode Pos"
        value={f.postalCode}
        onChangeText={(t) => update({ postalCode: onlyDigits(t) })}
        error={errors.postalCode}
        placeholder="5 digit"
        keyboardType="number-pad"
        maxLength={5}
      />
    </Screen>
  );
}
