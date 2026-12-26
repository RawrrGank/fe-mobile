import { useState } from "react";

import { LocationConsent, LocationPicker, LocationSettingsButton } from "@/components/onboarding";
import { Button, Notice, Checkbox, Screen, ScreenTitle, SelectField, TextField } from "@/components/ui";
import { DUMMY_ACCOUNT, REGIONS } from "@/mocks/fixtures";
import { useApplicationDraft } from "@/hooks/use-application-draft";
import { useCities } from "@/hooks/use-reference";
import { useStepNav } from "@/hooks/use-step-nav";
import { getDeviceLocation, needsLocationExplanation, type DeviceLocationFailure } from "@/lib/device-location";
import { onlyDigits } from "@/lib/format";
import { matchCity } from "@/lib/match-city";
import { addressSchema, formatBusinessLocation, parseBusinessLocation, type AddressForm, type GeoPoint } from "@/lib/validation";
import { reverseGeocode, type GeocodedPlace } from "@/services/geocoding";
import { useMock } from "@/services/http";
import { useOnboarding } from "@/store/onboarding-store";

const ADDRESS_MAX_LENGTH = 500;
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
  const { value: cities = [], error: citiesError, retry: retryCities } = useCities();
  const [cityCode, setCityCode] = useState(stored?.apiCityCode ?? application?.business?.city ?? "");
  const savedLocation = stored?.location ?? application?.business?.location;
  const [coordinates, setCoordinates] = useState(savedLocation ? `${savedLocation.lat}, ${savedLocation.lng}` : "");
  const [locationError, setLocationError] = useState<string>();
  const [locationHint, setLocationHint] = useState("");
  const [locating, setLocating] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof AddressForm, string>>>({});
  const update = (p: Partial<AddressForm>) => {
    setF((o) => ({ ...o, ...p }));
    setErrors((e) => ({ ...e, ...Object.fromEntries(Object.keys(p).map((k) => [k, undefined])) }));
  };

  const opts = (list: string[], current?: string) => [...new Set([...list, ...(current ? [current] : [])])]
    .map((v) => ({ value: v, label: v }));

  const toggleKtp = (v: boolean) => {
    update(v ? { useKtpAddress: true, ...DUMMY_ACCOUNT.ktpAddress } : { useKtpAddress: false });
  };

  const applyLocation = (point: GeoPoint, place?: GeocodedPlace) => {
    setCoordinates(formatBusinessLocation(point));
    setLocationError(undefined);
    if (!place) {
      setLocationHint("Alamat belum ditemukan. Periksa atau isi data alamat secara manual.");
      return;
    }
    const city = matchCity(cities, place.cityNames);
    setCityCode(city?.code ?? "");
    update({
      useKtpAddress: false,
      street: place.address.slice(0, ADDRESS_MAX_LENGTH),
      city: city?.name ?? (useMock ? place.cityNames[0] ?? "" : ""),
      province: place.province ?? "",
      district: place.district ?? "",
      village: place.village ?? "",
      postalCode: place.postalCode ?? "",
    });
    setLocationHint(city || useMock ? "Alamat dari peta bisa disunting." : "Pilih kota/kabupaten yang sesuai dari daftar.");
  };

  const fillFromCurrentLocation = async (explained = false) => {
    setExplaining(false);
    setBlocked(false);
    setLocating(true);
    setLocationError(undefined);
    if (!explained && await needsLocationExplanation()) {
      setLocating(false);
      setExplaining(true);
      return;
    }
    const result = await getDeviceLocation();
    if ("failure" in result) {
      setLocationError(LOCATION_FAILURE[result.failure]);
      setBlocked(result.failure === "blocked");
    } else {
      const place = await reverseGeocode(result.point).catch(() => undefined);
      applyLocation(result.point, place);
    }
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
      <Button title={parseBusinessLocation(coordinates) ? "Cari atau ubah lokasi" : "Cari alamat"} variant="outline"
        icon="map" disabled={locating || draft.busy} onPress={() => setMapOpen(true)} testID="btn-open-map" />
      <TextField
        label="Alamat toko/usaha"
        value={f.street}
        onChangeText={(street) => update({ street })}
        disabled={locating}
        error={errors.street}
        placeholder="Nama jalan, nomor, RT/RW"
        maxLength={ADDRESS_MAX_LENGTH}
      />
      {useMock ? <TextField label="Provinsi" value={f.province} onChangeText={(province) => update({ province })} error={errors.province} disabled={locating} /> : null}
      <SelectField
        label="Kota/kabupaten"
        value={useMock ? f.city : cityCode}
        options={useMock ? opts(REGIONS.city, f.city) : cities.map(({ code, name }) => ({ value: code, label: name }))}
        onChange={(value) => {
          setCityCode(value);
          update({ city: cities.find((city) => city.code === value)?.name ?? value });
        }}
        disabled={locating}
        error={errors.city}
      />
      {citiesError ? (
        <Notice tone="err" title={citiesError}>
          <Button title="Coba lagi" variant="link" onPress={retryCities} />
        </Notice>
      ) : null}
      {useMock ? <>
      <TextField label="Kecamatan" value={f.district} onChangeText={(district) => update({ district })} error={errors.district} disabled={locating} />
      <TextField label="Kelurahan/desa" value={f.village} onChangeText={(village) => update({ village })} error={errors.village} disabled={locating} />
      <TextField
        label="Kode Pos"
        value={f.postalCode}
        onChangeText={(t) => update({ postalCode: onlyDigits(t) })}
        disabled={locating}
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
        hint="Cari alamat, gunakan lokasi saat ini, atau isi koordinat secara manual."
        placeholder="-6.2000, 106.8167"
        error={locationError}
      />
      {locationHint ? <Notice tone="info">{locationHint}</Notice> : null}
      <Button title="Gunakan lokasi saat ini" variant="outline" icon="pin" loading={locating} disabled={draft.busy} onPress={() => void fillFromCurrentLocation()} />
      {explaining ? <LocationConsent onAllow={() => void fillFromCurrentLocation(true)} onCancel={() => setExplaining(false)} /> : null}
      {blocked ? <LocationSettingsButton /> : null}
      {mapOpen ? (
        <LocationPicker
          value={parseBusinessLocation(coordinates)}
          onClose={() => setMapOpen(false)}
          onConfirm={(point, place) => {
            applyLocation(point, place);
            setMapOpen(false);
          }}
        />
      ) : null}
    </Screen>
  );
}
