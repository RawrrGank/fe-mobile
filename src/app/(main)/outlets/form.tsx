import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";

import { LocationPicker } from "@/components/onboarding";
import { OutletOtp } from "@/components/outlets";
import { AppText, Button, EmptyState, Icon, Notice, Screen, SelectField, TextField } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { matchCity } from "@/lib/match-city";
import { formatBusinessLocation, parseBusinessLocation } from "@/lib/validation";
import { ApiError, useMock } from "@/services/http";
import { onboarding } from "@/services/onboarding";
import { rupiah, timeWib } from "@/lib/format";
import { outlets, type OutletChange, type OutletDetail, type OutletFields, type PendingOutletChange } from "@/services/outlets";
import { payments } from "@/services/payments";
import { settlements } from "@/services/settlements";
import { colors, fonts } from "@/theme";
import { verifyOwner } from "@/store/app-lock-store";
import { suspendedMessage, useMerchantStatus } from "@/store/merchant-status-store";
import { useFormDraft } from "@/store/form-draft-store";
import { useOutletStore } from "@/store/outlet-store";
import { useAuthStore, withSession } from "@/store/session-store";

const titles = {
  CREATE: "Tambah outlet", UPDATE: "Ubah outlet", CHANGE_ACCOUNT: "Ganti rekening",
  ACTIVATE: "Aktifkan outlet", DEACTIVATE: "Nonaktifkan outlet",
};
type Mode = keyof typeof titles;

type Field = "name" | "qrisName" | "coordinates" | "address" | "city" | "account";
type Errors = Partial<Record<Field, string>>;
/** Nama kolom di API → kolom di form. */
const API_FIELD: Record<string, Field> = {
  name: "name", displayNameQris: "qrisName", location: "coordinates", "location.lat": "coordinates", "location.lng": "coordinates",
  address: "address", cityCode: "city", settlementAccountId: "account",
};

/**
 * Part 3 P2: show the effect of a change, and block a deactivation that would be refused, BEFORE asking for OTP.
 * TODO(backend): no preflight endpoint yet — pending QR comes from GET /payments?status=PENDING&outletId=.
 * Each check is best-effort; the server still validates on request.
 */
type Preflight = { pendingNet?: number; nextAt?: string; onlyActive?: boolean; pendingQr?: number };
async function loadPreflight(id: string, mode: Mode): Promise<Preflight> {
  if (mode === "CHANGE_ACCOUNT") {
    const upcoming = await settlements.upcoming(id).catch(() => undefined);
    return { pendingNet: upcoming?.pendingNet, nextAt: upcoming?.nextSettlementAt };
  }
  if (mode === "DEACTIVATE") {
    const [list, pending] = await Promise.all([
      outlets.list().catch(() => undefined),
      payments.list({ outletId: id, page: 1, status: "PENDING" }).catch(() => undefined),
    ]);
    return {
      onlyActive: list ? list.filter((item) => item.status === "ACTIVE").length <= 1 : undefined,
      pendingQr: pending?.data.length,
    };
  }
  return {};
}

/** "rina@kopisenja.id" → "r•••@kopisenja.id" for the OTP button. */
function maskEmail(email?: string | null) {
  if (!email || !email.includes("@")) return undefined;
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}•••@${domain}`;
}

export default function OutletFormRoute() {
  const suspended = useMerchantStatus((state) => state.status === "SUSPENDED");
  const { id, action } = useLocalSearchParams<{ id?: string; action?: Mode }>();
  const mode = id ? action && action !== "CREATE" && action in titles ? action : "UPDATE" : "CREATE";
  const load = useCallback(async () => {
    const editFields = mode === "CREATE" || mode === "UPDATE";
    const pickAccount = mode === "CREATE" || mode === "CHANGE_ACCOUNT";
    const [outlet, cities, accounts, preflight] = await Promise.all([
      id ? outlets.detail(id) : undefined,
      editFields ? (useMock ? onboarding.cities("") : withSession(onboarding.cities)) : [],
      pickAccount ? outlets.eligibleAccounts() : [],
      id ? loadPreflight(id, mode) : undefined,
    ]);
    return { outlet, cities, accounts, preflight };
  }, [id, mode]);
  const { value, error, retry } = useApiQuery(["outlets", "form", id, mode], load);
  // Kembali dari "Lihat pembayaran menunggu": periksa ulang tanpa menutup form (isian tetap, kuncinya sama).
  const focusedBefore = useRef(false);
  useFocusEffect(useCallback(() => {
    if (focusedBefore.current) retry();
    focusedBefore.current = true;
  }, [retry]));
  const [conflict, setConflict] = useState("");
  if (suspended) return <Screen title={titles[mode]} back><Notice tone="warn">{suspendedMessage}</Notice></Screen>;
  if (!value) return <Screen title={titles[mode]} back>
    {error ? <EmptyState title={error} action={<Button title="Coba lagi" onPress={retry} />} /> : <ActivityIndicator />}
  </Screen>;
  return <OutletForm key={`${id ?? "new"}:${mode}`} mode={mode} {...value} conflict={conflict}
    onConflict={(message) => { setConflict(message); retry(); }} />;
}

function OutletForm({ mode, outlet, cities, accounts, preflight, conflict, onConflict }: {
  mode: Mode;
  outlet?: OutletDetail;
  preflight?: Preflight;
  cities: Awaited<ReturnType<typeof onboarding.cities>>;
  accounts: Awaited<ReturnType<typeof outlets.eligibleAccounts>>;
  conflict: string;
  onConflict: (message: string) => void;
}) {
  // Draf hanya untuk "Tambah outlet"; ubah data selalu mulai dari data server.
  const [draft] = useState(() => (mode === "CREATE" ? useFormDraft.getState().outlet : null));
  const [name, setName] = useState(draft?.name ?? outlet?.name ?? "");
  const [qrisName, setQrisName] = useState(draft?.qrisName ?? outlet?.displayNameQris ?? "");
  const [address, setAddress] = useState(draft?.address ?? outlet?.address ?? "");
  const [city, setCity] = useState(draft?.city ?? outlet?.cityCode ?? "");
  const [coordinates, setCoordinates] = useState(() => draft?.coordinates
    ?? (outlet?.location ? `${outlet.location.lat}, ${outlet.location.lng}` : ""));
  const location = parseBusinessLocation(coordinates);
  const [locationHint, setLocationHint] = useState("");
  const [accountId, setAccountId] = useState(draft?.accountId ?? outlet?.settlementAccount?.id ?? "");
  const [mapOpen, setMapOpen] = useState(false);
  const [pending, setPending] = useState<PendingOutletChange>();
  const [done, setDone] = useState<{ outlet: OutletDetail; summary: string }>();
  const email = maskEmail(useAuthStore((state) => state.user?.email));
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [error, setError] = useState<{ message: string; pending?: boolean }>();
  const [errors, setErrors] = useState<Errors>({});
  /** Mengubah isian sekaligus menghapus galat kolom itu. */
  const edit = (field: Field, set: (value: string) => void) => (value: string) => {
    set(value);
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const editFields = mode === "CREATE" || mode === "UPDATE";
  const pickAccount = mode === "CREATE" || mode === "CHANGE_ACCOUNT";

  const hasDraft = mode === "CREATE" && !!(name || qrisName || address || city || coordinates || accountId);
  useEffect(() => {
    if (mode !== "CREATE" || done) return;
    useFormDraft.getState().setOutlet(hasDraft ? { name, qrisName, address, city, coordinates, accountId } : null);
  }, [mode, done, hasDraft, name, qrisName, address, city, coordinates, accountId]);

  function clearFields() {
    for (const set of [setName, setQrisName, setAddress, setCity, setCoordinates, setAccountId, setLocationHint]) set("");
    setError(undefined);
    setErrors({});
  }

  async function request(body: OutletChange) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(undefined);
    try {
      setPending(await outlets.request(body));
    } catch (failure) {
      const code = failure instanceof ApiError ? failure.code : undefined;
      const found: Errors = {};
      for (const [key, message] of Object.entries(fieldErrors(failure))) {
        const field = API_FIELD[key.replace(/^data\./, "")];
        if (field) found[field] ??= message;
      }
      if (code === "OUTLET_NAME_ALREADY_USED") found.name = errorMessage(failure);
      if (code && ["BANK_ACCOUNT_NOT_OWNED", "BANK_ACCOUNT_ALREADY_LINKED", "BANK_ACCOUNT_NOT_FOUND"].includes(code)) found.account = errorMessage(failure);
      setErrors(found);
      if (!Object.keys(found).length) setError({ message: errorMessage(failure), pending: code === "OUTLET_HAS_PENDING_PAYMENTS" });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function submit() {
    // Semua kolom diperiksa sekaligus, bukan berhenti di galat pertama.
    const found: Errors = {};
    if (editFields) {
      if (name.trim().length < 3) found.name = "Nama outlet minimal 3 karakter.";
      if (!/^[A-Za-z0-9 .,-]{1,25}$/.test(qrisName.trim())) found.qrisName = "Isi dengan huruf, angka, spasi, titik, koma, atau tanda hubung.";
      if (coordinates.trim() && !location) found.coordinates = "Isi koordinat dengan format lintang, bujur atau pilih titik di peta.";
      else if (mode === "CREATE" && !location) found.coordinates = "Pilih titik di peta atau isi koordinatnya.";
      if (!address.trim()) found.address = "Isi alamat outlet.";
      if (!city) found.city = "Pilih kota/kabupaten.";
    }
    if (pickAccount && !accounts.some((account) => account.id === accountId)) found.account = "Pilih rekening pencairan.";
    setError(undefined);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (editFields) {
      const fields: Omit<OutletFields, "location"> = { name: name.trim(), displayNameQris: qrisName.trim(), address: address.trim(), cityCode: city };
      if (mode === "CREATE") {
        if (location) void request({ type: mode, data: { ...fields, location, settlementAccountId: accountId } });
        return;
      }
      if (!outlet) return;
      const changes: Partial<OutletFields> = {};
      if (outlet.name !== fields.name) changes.name = fields.name;
      if (outlet.displayNameQris !== fields.displayNameQris) changes.displayNameQris = fields.displayNameQris;
      if (outlet.address !== fields.address) changes.address = fields.address;
      if (outlet.cityCode !== city) changes.cityCode = city;
      if (location && (outlet.location?.lat !== location.lat || outlet.location?.lng !== location.lng)) changes.location = location;
      if (!Object.keys(changes).length) {
        setError({ message: "Belum ada data yang berubah." });
        return;
      }
      const send = () => void request({ type: "UPDATE", outletId: outlet.id, data: changes });
      if (changes.cityCode || changes.displayNameQris) {
        Alert.alert("Cetak ulang QRIS", "QRIS yang sudah tercetak masih bisa dibayar. Nama atau kota lama tetap tampil di aplikasi pembayar. Cetak ulang setelah perubahan selesai.", [
          { text: "Batal", style: "cancel" }, { text: "Lanjutkan", onPress: send },
        ]);
      } else send();
      return;
    }
    if (!outlet) return;
    if (mode === "CHANGE_ACCOUNT") {
      // Kode OTP masuk ke email yang biasanya terbuka di HP yang sama, jadi pemilik diverifikasi dulu.
      void verifyOwner(`Ganti rekening pencairan ${outlet.name}.`).then((ok) => {
        if (ok) void request({ type: mode, outletId: outlet.id, data: { settlementAccountId: accountId } });
      });
    } else {
      void request({ type: mode, outletId: outlet.id });
    }
  }

  if (done) {
    const leave = () => {
      if (outlet && router.canGoBack()) router.back();
      else router.replace({ pathname: "/outlets/[id]", params: { id: done.outlet.id } });
    };
    return (
      <Screen title={titles[mode]} footer={<Button title="Kembali ke outlet" onPress={leave} testID="btn-outlet-done" />}>
        <View style={{ alignItems: "center", gap: 10, paddingTop: 32 }}>
          <View style={styles.doneIcon}><Icon name="check" size={30} color={colors.white} strokeWidth={3} /></View>
          <AppText variant="h1" center>Perubahan diterapkan</AppText>
          <AppText variant="small" color={colors.muted} center>{done.summary}</AppText>
        </View>
        {mode === "CHANGE_ACCOUNT" && done.outlet.settlementAccount ? (
          <AppText variant="small" center>{`Settlement berikutnya masuk ke ${done.outlet.settlementAccount.accountNumberMasked}.`}</AppText>
        ) : null}
        {mode === "UPDATE" || mode === "CREATE" ? (
          <AppText variant="small" color={colors.muted} center>Bila nama atau kota QRIS berubah, cetak ulang QRIS statis dari menu QRIS.</AppText>
        ) : null}
      </Screen>
    );
  }

  if (pending) return <OutletOtp initial={pending} onCancel={() => setPending(undefined)}
    onConflict={onConflict} onDone={(updated) => {
      useOutletStore.getState().invalidate();
      if (mode === "CREATE") useFormDraft.getState().setOutlet(null);
      setDone({ outlet: updated, summary: pending.summary });
    }} />;

  const selectedAccount = accounts.find((account) => account.id === accountId);
  const blocked = mode === "DEACTIVATE" && (preflight?.onlyActive || !!preflight?.pendingQr);
  const impact: string[] =
    mode === "CHANGE_ACCOUNT" ? [
      selectedAccount && selectedAccount.id !== outlet?.settlementAccount?.id
        ? `Rekening ${outlet?.settlementAccount?.accountNumberMasked ?? "—"} → ${selectedAccount.accountNumberMasked}`
        : "Pilih rekening lain untuk outlet ini.",
      preflight?.pendingNet != null && preflight.nextAt
        ? `Dana menunggu ${rupiah(preflight.pendingNet)} masuk ke rekening baru pada ${timeWib(preflight.nextAt).replace(":", ".")} WIB.`
        : "Dana yang belum dicairkan masuk ke rekening baru pada jadwal berikutnya.",
    ]
    : mode === "DEACTIVATE" ? [
      "QRIS statis tetap menerima pembayaran.",
      `Kasir di outlet ini tidak bisa login${outlet?.cashiers.length ? ` (${outlet.cashiers.length} kasir)` : ""}.`,
      "Terima Pembayaran dan Mode Kasir tidak tersedia untuk outlet ini.",
    ]
    : mode === "ACTIVATE" ? ["Kasir outlet ini bisa login lagi.", "Terima Pembayaran dan Mode Kasir tersedia lagi."]
    : [];

  return (
    <Screen title={titles[mode]} back>
      {conflict ? <Notice tone="err">{conflict}</Notice> : null}
      {error ? <Notice tone="err">{error.message}</Notice> : null}
      {error?.pending && outlet ? <>
        <Button title="Lihat pembayaran menunggu" variant="outline" onPress={() => {
          useOutletStore.getState().select(outlet.id);
          router.push({ pathname: "/transactions", params: { status: "PENDING" } });
        }} />
        <Button title="Lihat order menunggu" variant="outline" onPress={() => {
          useOutletStore.getState().select(outlet.id);
          router.push({ pathname: "/reports", params: { tab: "orders", status: "PENDING" } });
        }} />
      </> : null}
      {!editFields && outlet ? <AppText variant="h2">{outlet.name}</AppText> : null}
      {hasDraft ? <Button title="Kosongkan isian" variant="link" size="sm" disabled={busy} onPress={clearFields} /> : null}
      {editFields ? <>
        <TextField label="Nama outlet" value={name} onChangeText={edit("name", setName)} maxLength={40} autoCorrect={false} error={errors.name} />
        <TextField label="Nama tampilan QRIS" value={qrisName} onChangeText={edit("qrisName", setQrisName)} maxLength={25} autoCorrect={false} error={errors.qrisName} />
        <Button title={location ? "Cari atau ubah lokasi" : "Cari alamat"} variant="outline" icon="map"
          disabled={busy} onPress={() => setMapOpen(true)} />
        <TextField label="Koordinat outlet" value={coordinates} onChangeText={edit("coordinates", setCoordinates)} editable={!busy} error={errors.coordinates}
          placeholder="-6.921846, 107.607083" hint="Lintang, bujur" />
        <TextField label="Alamat" value={address} onChangeText={edit("address", setAddress)} maxLength={500} multiline error={errors.address} />
        <SelectField label="Kota/kabupaten" value={city} onChange={edit("city", setCity)} error={errors.city}
          options={cities.map(({ code, name }) => ({ value: code, label: name }))} />
        {locationHint ? <AppText variant="caption" color={colors.muted}>{locationHint}</AppText> : null}
      </> : null}
      {mapOpen ? <LocationPicker value={location} onClose={() => setMapOpen(false)}
        onConfirm={(point, place) => {
          setCoordinates(formatBusinessLocation(point));
          setErrors((current) => ({ ...current, coordinates: undefined, ...(place ? { address: undefined, city: undefined } : {}) }));
          if (place) {
            const match = matchCity(cities, place.cityNames);
            setAddress(place.address.slice(0, 500));
            setCity(match?.code ?? "");
            setLocationHint(match ? "Alamat dari peta bisa disunting." : "Pilih kota/kabupaten yang sesuai dari daftar.");
          } else {
            setLocationHint("Alamat belum ditemukan. Periksa atau isi alamat dan kota/kabupaten.");
          }
          setMapOpen(false);
        }} /> : null}
      {pickAccount ? <>
        <SelectField label="Rekening pencairan" value={accountId} onChange={edit("account", setAccountId)} error={errors.account}
          options={accounts.map(({ id, holderName, accountNumberMasked }) => ({ value: id, label: `${accountNumberMasked} · ${holderName}` }))} />
        {!accounts.length ? <Notice tone="info">Belum ada rekening aktif yang dapat dipilih.</Notice> : null}
      </> : null}
      {impact.length ? (
        <View style={styles.impact}>
          <AppText style={{ fontFamily: fonts.extrabold, fontSize: 15 }}>Yang akan berubah</AppText>
          {impact.map((line) => (
            <View key={line} style={{ flexDirection: "row", gap: 8 }}>
              <AppText color={colors.muted}>•</AppText>
              <AppText variant="small" style={{ flex: 1 }}>{line}</AppText>
            </View>
          ))}
        </View>
      ) : null}
      {mode === "DEACTIVATE" && preflight?.onlyActive ? (
        <Notice tone="warn" title="Belum bisa dinonaktifkan">Ini satu-satunya outlet aktif. Aktifkan atau tambah outlet lain dulu.</Notice>
      ) : null}
      {mode === "DEACTIVATE" && preflight?.pendingQr && outlet ? (
        <Notice tone="warn" title="Belum bisa dinonaktifkan">
          {`Masih ada ${preflight.pendingQr} QR menunggu pembayaran. Selesaikan atau batalkan dulu.`}
        </Notice>
      ) : null}
      {mode === "DEACTIVATE" && preflight?.pendingQr && outlet ? (
        <Button title={`Lihat ${preflight.pendingQr} QR menunggu`} variant="link" onPress={() => {
          useOutletStore.getState().select(outlet.id);
          router.push({ pathname: "/transactions", params: { status: "PENDING" } });
        }} />
      ) : null}
      {Object.values(errors).some(Boolean) ? (
        <AppText variant="small" color={colors.danger} accessibilityRole="alert">Lengkapi atau perbaiki kolom yang ditandai merah.</AppText>
      ) : null}
      <Button title={email ? `Kirim kode ke ${email}` : "Kirim kode OTP"} testID="btn-outlet-send-otp"
        variant={mode === "DEACTIVATE" ? "danger" : "primary"}
        disabled={busy || blocked || (pickAccount && (!accounts.length || (mode === "CHANGE_ACCOUNT" && accountId === outlet?.settlementAccount?.id)))}
        onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  impact: { gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  doneIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.success, alignItems: "center", justifyContent: "center" },
});
