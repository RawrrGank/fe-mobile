import { useEffect, useState } from "react";

import { Alert } from "react-native";

import { LocationPicker } from "@/components/onboarding";
import { Button, Notice, Checkbox, Screen, ScreenTitle, SelectField, TextField } from "@/components/ui";
import { DUMMY_ACCOUNT, REGIONS } from "@/mocks/fixtures";
import { useApplicationDraft } from "@/hooks/use-application-draft";
import { useStepNav } from "@/hooks/use-step-nav";
import { getDeviceLocation, type DeviceLocationFailure } from "@/lib/device-location";
import { onlyDigits } from "@/lib/format";
import { addressSchema, formatBusinessLocation, parseBusinessLocation, type AddressForm } from "@/lib/validation";
import { useMock } from "@/services/http";
import { onboarding } from "@/services/onboarding";
import { withSession } from "@/store/session-store";
import { useOnboarding } from "@/store/onboarding-store";

const INVALID_COORDINATES = "Masukkan lintang dan bujur dengan format seperti -6.2000, 106.8167.";

const LOCATION_FAILURE: Record<DeviceLocationFailure, string> = {
  disabled: "Aktifkan layanan lokasi di pengaturan perangkat, lalu coba lagi.",
  denied: "Izinkan akses lokasi untuk mengisi titik usaha, atau masukkan koordinat secara manual.",
  blocked: "Aktifkan izin lokasi untuk aplikasi di pengaturan perangkat, atau masukkan koordinat secara manual.",
  failed: "Lokasi saat ini gagal didapat. Coba lagi atau masukkan koordinat secara manual.",
};

/** Step 8 — prototype `onb-alamat`. */
export default function AddressStep() {
  const stored = useOnboarding((s) => s.address);
  const application = useOnboarding((s) => s.application);
  const draft = useApplicationDraft();
  const storedUseKtp = useOnboarding((s) => s.useKtpAddress);
  const set = useOnboarding((s) => s.set);
  const { next, fromReview } = useStepNav();

  const [f, setF] = useState<AddressForm>({
    useKtpAddress: storedUseKtp,
    street: stored?.street ?? application?.business?.address ?? "",
    province: stored?.province ?? "",
    city: stored?.city ?? "",
    district: stored?.district ?? "",
    village: stored?.village ?? "",
    postalCode: stored?.postalCode ?? "",
  });
  const [cities, setCities] = useState<Awaited<ReturnType<typeof onboarding.cities>>>([]);
  const [cityCode, setCityCode] = useState(stored?.apiCityCode ?? application?.business?.city ?? "");
  const savedLocation = stored?.location ?? application?.business?.location;
  const [coordinates, setCoordinates] = useState(savedLocation ? `${savedLocation.lat}, ${savedLocation.lng}` : "");
  const [locationError, setLocationError] = useState<string>();
  const [locating, setLocating] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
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

  const opts = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  const toggleKtp = (v: boolean) => {
    update(v ? { useKtpAddress: true, ...DUMMY_ACCOUNT.ktpAddress } : { useKtpAddress: false });
  };

  const fillFromCurrentLocation = async () => {
    setLocating(true);
    setLocationError(undefined);
    const result = await getDeviceLocation();
    if ("failure" in result) setLocationError(LOCATION_FAILURE[result.failure]);
    else setCoordinates(formatBusinessLocation(result.point));
    setLocating(false);
  };

  const submit = async () => {
    const location = parseBusinessLocation(coordinates);
    if (!useMock) {
      const street = f.street.trim();
      const city = cities.find(({ code }) => code === cityCode);
      if (street.length < 10 || !city) {
        setErrors({ street: street.length < 10 ? "Isi alamat lengkap." : undefined, city: city ? undefined : "Pilih kota dari daftar." });
        return;
      }
      if (!location) {
        setLocationError(INVALID_COORDINATES);
        return;
      }
      if (await draft.save({ business: { address: street, city: city.code, location } })) {
        set({ address: { ...f, street, city: city.name, apiCityCode: city.code, location } });
        next(9);
      }
      return;
    }
    const r = addressSchema.safeParse(f);
    if (!r.success) {
      const fe = r.error.flatten().fieldErrors;
      return setErrors(Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v?.[0]])));
    }
    if (coordinates.trim() && !location) {
      setLocationError(INVALID_COORDINATES);
      return;
    }
    const { useKtpAddress, ...address } = r.data;
    set({ useKtpAddress, address: { ...address, apiCityCode: cityCode || undefined, location } });
    next(9);
  };

  return (
    <Screen back step={8} footer={<Button title={fromReview ? "Simpan" : "Lanjut"} loading={draft.busy} disabled={locating} onPress={submit} testID="btn-next" />}>
      <ScreenTitle title="Isi alamat usaha kamu" subtitle="Pastiin data yang kamu masukin udah sesuai." />

      {useMock ? <Checkbox checked={f.useKtpAddress} onChange={toggleKtp} label="Gunakan alamat KTP untuk alamat usaha" /> : null}
      <TextField
        label="Alamat toko/usaha"
        value={f.street}
        onChangeText={(street) => update({ street })}
        error={errors.street}
        placeholder="Nama jalan, nomor, RT/RW"
        maxLength={120}
      />
      {useMock ? <SelectField label="Provinsi" value={f.province} options={opts(REGIONS.province)} onChange={(province) => update({ province })} error={errors.province} /> : null}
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
      {useMock ? <>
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
      </> : null}
      {draft.error ? <Notice tone="err">{draft.error}</Notice> : null}
      <TextField
        label="Titik lokasi usaha"
        value={coordinates}
        onChangeText={(value) => {
          setCoordinates(value);
          setLocationError(undefined);
        }}
        disabled={locating || draft.busy}
        hint="Pilih titik di peta, gunakan lokasi saat ini saat kamu berada di tempat usaha, atau isi koordinat secara manual."
        placeholder="-6.2000, 106.8167"
        error={locationError}
      />
      <Button title={parseBusinessLocation(coordinates) ? "Ubah di peta" : "Pilih di peta"} variant="outline" icon="map" disabled={locating || draft.busy} onPress={() => setMapOpen(true)} testID="btn-open-map" />
      <Button title="Gunakan lokasi saat ini" variant="outline" icon="pin" loading={locating} disabled={draft.busy} onPress={fillFromCurrentLocation} />
      {mapOpen ? (
        <LocationPicker
          value={parseBusinessLocation(coordinates)}
          onClose={() => setMapOpen(false)}
          onConfirm={(point) => {
            setCoordinates(formatBusinessLocation(point));
            setLocationError(undefined);
            setMapOpen(false);
          }}
        />
      ) : null}
    </Screen>
  );
}
