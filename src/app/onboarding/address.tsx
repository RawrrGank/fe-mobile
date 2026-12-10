import { useEffect, useState } from "react";

import { Alert } from "react-native";

import { Button, Checkbox, Screen, ScreenTitle, SelectField, TextField } from "@/components/ui";
import { DUMMY_ACCOUNT, REGIONS } from "@/mocks/fixtures";
import { useStepNav } from "@/hooks/use-step-nav";
import { onlyDigits } from "@/lib/format";
import { addressSchema, type AddressForm } from "@/lib/validation";
import { useMock } from "@/services/http";
import { onboarding } from "@/services/onboarding";
import { withSession } from "@/store/session-store";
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
  const [cities, setCities] = useState<Awaited<ReturnType<typeof onboarding.cities>>>([]);
  const [cityCode, setCityCode] = useState(stored?.apiCityCode ?? "");
  useEffect(() => {
    let active = true;
    const request = useMock ? onboarding.cities("") : withSession(onboarding.cities);
    void request.then((list) => {
      if (active) setCities(list);
    }).catch((error: Error) => {
      if (active) Alert.alert("Gagal memuat kota", error.message);
    });
    return () => { active = false; };
  }, []);
  const [errors, setErrors] = useState<Partial<Record<keyof AddressForm, string>>>({});
  const update = (p: Partial<AddressForm>) => {
    setF((o) => ({ ...o, ...p }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(p).map((k) => [k, undefined])) }));
  };

  // TODO(BE): hierarki wilayah masih memakai daftar lokal. Master BE hanya menyediakan kota.
  const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  const toggleKtp = (v: boolean) => {
    // TODO(BE): alamat KTP terverifikasi untuk autofill.
    if (v && !useMock) {
      Alert.alert("Alamat KTP belum tersedia", "Isi alamat usaha secara manual.");
      return;
    }
    update(v ? { useKtpAddress: true, ...DUMMY_ACCOUNT.ktpAddress } : { useKtpAddress: false });
  };

  const submit = () => {
    const r = addressSchema.safeParse(f);
    if (!r.success) {
      const fe = r.error.flatten().fieldErrors;
      return setErrors(Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v?.[0]])));
    }
    const { useKtpAddress, ...address } = r.data;
    if (!useMock && !cities.some((city) => city.code === cityCode && city.name === address.city)) {
      setErrors({ city: "Pilih kota dari daftar." });
      return;
    }
    set({ useKtpAddress, address: { ...address, apiCityCode: cityCode || undefined } });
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
      <SelectField
        label="Kota"
        value={useMock ? f.city : cityCode}
        options={useMock ? opts(REGIONS.city) : cities.map(({ code, name }) => ({ value: code, label: name }))}
        onChange={(value) => {
          setCityCode(value);
          update({ city: cities.find((city) => city.code === value)?.name ?? value });
        }}
        error={errors.city}
      />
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
