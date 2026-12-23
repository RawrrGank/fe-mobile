import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, Button, FlatRow, Icon, LoadingView, Notice, TextField } from "@/components/ui";
import { getDeviceLocation, needsLocationExplanation, type DeviceLocationFailure } from "@/lib/device-location";
import { formatBusinessLocation, type GeoPoint } from "@/lib/validation";
import { reverseGeocode, searchPlaces, type GeocodedPlace } from "@/services/geocoding";
import { colors, radius } from "@/theme";

import { LocationConsent, LocationSettingsButton } from "../location-consent";
import { MapFrame } from "./map-frame";
import type { MapCamera, MapEvent, MapFrameHandle } from "./map-types";

const DEFAULT_CAMERA: MapCamera = { lat: -6.175392, lng: 106.827153, zoom: 12 };
const PLACE_ZOOM = 17;
const MIN_CONFIRM_ZOOM = 14.5;

const FAILURE: Record<DeviceLocationFailure, string> = {
  disabled: "Aktifkan layanan lokasi perangkat atau cari alamat.",
  denied: "Izinkan akses lokasi perangkat atau cari alamat.",
  blocked: "Aktifkan izin lokasi di pengaturan perangkat atau cari alamat.",
  failed: "Lokasi saat ini belum bisa didapat. Coba lagi atau cari alamat.",
};

type Props = {
  value?: GeoPoint;
  onConfirm: (point: GeoPoint, place?: GeocodedPlace) => void;
  onClose: () => void;
};

const samePoint = (a: GeoPoint, b: GeoPoint) =>
  Math.abs(a.lat - b.lat) < 0.00002 && Math.abs(a.lng - b.lng) < 0.00002;

/** Shared full-screen location picker for outlet and onboarding forms. */
export function LocationPicker({ value, onConfirm, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const map = useRef<MapFrameHandle>(null);
  const [camera, setCamera] = useState<MapCamera>(value ? { ...value, zoom: PLACE_ZOOM } : DEFAULT_CAMERA);
  const [target, setTarget] = useState<{ camera: MapCamera; place?: GeocodedPlace }>();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<GeocodedPlace[]>();
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [locating, setLocating] = useState(false);
  const [failure, setFailure] = useState<DeviceLocationFailure>();
  const [confirming, setConfirming] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const searchRequest = useRef(0);
  const locationRequest = useRef(0);
  const locked = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      searchRequest.current += 1;
      locationRequest.current += 1;
    };
  }, []);

  useEffect(() => {
    if (status === "ready" && target) map.current?.focus(target.camera);
  }, [status, target]);

  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus("error"), 15_000);
    return () => clearTimeout(timer);
  }, [status, attempt]);

  const onEvent = useCallback((event: MapEvent) => {
    if (event.type === "move") setCamera({ lat: event.lat, lng: event.lng, zoom: event.zoom });
    else setStatus(event.type);
  }, []);

  const focusPoint = (point: GeoPoint, place?: GeocodedPlace) => {
    const next = { ...point, zoom: PLACE_ZOOM };
    setCamera(next);
    setTarget({ camera: next, place });
  };

  const search = async () => {
    const query = term.trim();
    if (query.length < 3 || searching || locked.current) return;
    Keyboard.dismiss();
    const id = ++searchRequest.current;
    setSearching(true);
    setSearchError("");
    setResults(undefined);
    try {
      const places = await searchPlaces(query);
      if (id === searchRequest.current) setResults(places);
    } catch {
      if (id === searchRequest.current) setSearchError("Pencarian alamat gagal. Coba lagi.");
    } finally {
      if (id === searchRequest.current) setSearching(false);
    }
  };

  const choose = (place: GeocodedPlace) => {
    locationRequest.current += 1;
    setLocating(false);
    setExplaining(false);
    setFailure(undefined);
    setResults(undefined);
    focusPoint(place.point, place);
  };

  const locate = async (explained = false) => {
    if (locating || locked.current) return;
    const id = ++locationRequest.current;
    setExplaining(false);
    setLocating(true);
    setFailure(undefined);
    if (!explained && await needsLocationExplanation()) {
      if (id !== locationRequest.current) return;
      setLocating(false);
      setExplaining(true);
      return;
    }
    if (id !== locationRequest.current) return;
    const result = await getDeviceLocation();
    if (id !== locationRequest.current) return;
    setLocating(false);
    if ("failure" in result) setFailure(result.failure);
    else {
      searchRequest.current += 1;
      setSearching(false);
      setResults(undefined);
      focusPoint(result.point);
    }
  };

  const point = status === "ready" ? camera : target?.camera ?? value;
  const blocker = !point || (!target && !value && samePoint(point, DEFAULT_CAMERA))
    ? "Cari alamat atau pilih titik"
    : status === "ready" && camera.zoom < MIN_CONFIRM_ZOOM ? "Perbesar peta dulu" : undefined;
  const confirm = async () => {
    if (locked.current || !point || blocker) return;
    locked.current = true;
    setConfirming(true);
    const { lat, lng } = point;
    const chosen = target?.place && samePoint(point, target.place.point) ? target.place : undefined;
    try {
      const place = chosen ?? await reverseGeocode({ lat, lng }).catch(() => undefined);
      if (mounted.current) onConfirm({ lat, lng }, place);
    } finally {
      locked.current = false;
      if (mounted.current) setConfirming(false);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]} accessibilityViewIsModal>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Kembali ke alamat">
            <Icon name="back" size={22} />
          </Pressable>
          <AppText variant="title" accessibilityRole="header" style={styles.title}>Pilih titik lokasi</AppText>
          <View style={styles.iconBtn} />
        </View>

        <View style={styles.search}>
          <View style={styles.searchRow}>
            <View style={styles.input}>
              <TextField label="Cari alamat" placeholder="Nama jalan atau tempat" value={term} maxLength={150}
                autoCorrect={false} returnKeyType="search" onSubmitEditing={() => void search()}
                onChangeText={(text) => {
                  searchRequest.current += 1;
                  setTerm(text);
                  setResults(undefined);
                  setSearchError("");
                  setSearching(false);
                }} />
            </View>
            <Button title="Cari" variant="outline" disabled={term.trim().length < 3 || confirming}
              loading={searching} onPress={() => void search()} />
          </View>
          {searchError ? <AppText variant="caption" color={colors.danger} accessibilityLiveRegion="polite">{searchError}</AppText> : null}
          {results?.length === 0 ? <AppText variant="caption" color={colors.muted}>Alamat tidak ditemukan. Coba kata kunci lain.</AppText> : null}
          {!!results?.length && (
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.results}>
              {results.map((place) => (
                <FlatRow key={`${place.point.lat},${place.point.lng}:${place.title}`} title={place.title}
                  subtitle={place.address} chevron disabled={confirming} onPress={() => choose(place)} />
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.map}>
          {status === "error" ? (
            <View style={styles.error}>
              <Icon name="map" size={34} color={colors.muted} />
              <AppText variant="bodyStrong" center>Peta belum bisa dimuat</AppText>
              <AppText variant="caption" center color={colors.muted}>Kamu tetap bisa mencari alamat atau memakai Lokasi saya.</AppText>
              <Button title="Muat ulang peta" size="sm" variant="outline" onPress={() => { setAttempt((n) => n + 1); setStatus("loading"); }} />
            </View>
          ) : (
            <>
              <MapFrame key={attempt} ref={map} initial={camera} onEvent={onEvent} />
              {status === "loading" ? <View style={styles.loading}><LoadingView label="Memuat peta…" /></View> : (
                <View style={styles.pin} pointerEvents="none">
                  <View style={styles.pinHead}><View style={styles.pinHole} /></View>
                  <View style={styles.pinStem} />
                </View>
              )}
            </>
          )}
          <Pressable onPress={() => void locate()} disabled={locating || confirming} style={styles.locate}
            accessibilityRole="button" accessibilityLabel="Lokasi saya" accessibilityState={{ busy: locating }}>
            {locating ? <ActivityIndicator color={colors.tealDark} /> : <Icon name="aim" color={colors.tealDark} />}
          </Pressable>
          {failure ? (
            <View style={styles.notice}>
              <Notice tone="warn">{FAILURE[failure]}</Notice>
              {failure === "blocked" ? <LocationSettingsButton /> : null}
            </View>
          ) : null}
        </View>

        <View style={styles.panel}>
          {explaining ? <LocationConsent onAllow={() => void locate(true)} onCancel={() => setExplaining(false)} /> : null}
          {status === "ready" ? <AppText variant="caption">Ketuk titik atau geser peta agar pin tepat di lokasi usaha.</AppText> : null}
          {point ? <AppText variant="small" weight="semibold" color={colors.tealDeep}>{formatBusinessLocation(point)}</AppText> : null}
          <Button title={blocker ?? "Pakai titik ini"} disabled={!!blocker || locating} loading={confirming}
            onPress={() => void confirm()} testID="btn-confirm-location" />
          <AppText variant="caption" color={colors.muted}>Kata pencarian dan titik terpilih dikirim ke Photon.</AppText>
          <AppText variant="caption" color={colors.muted} accessibilityRole="link"
            onPress={() => void Linking.openURL("https://www.openstreetmap.org/copyright").catch(() => undefined)}>
            Pencarian alamat © OpenStreetMap contributors
          </AppText>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  header: { minHeight: 48, flexDirection: "row", alignItems: "center", paddingHorizontal: 6 },
  title: { flex: 1, textAlign: "center" },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  search: { paddingHorizontal: 16, paddingBottom: 10, gap: 6 },
  searchRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1 },
  results: { maxHeight: 148 },
  map: { flex: 1, overflow: "hidden", backgroundColor: colors.surface },
  loading: { ...StyleSheet.absoluteFill, backgroundColor: colors.surface },
  error: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 52, gap: 6 },
  panel: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  notice: { position: "absolute", top: 8, left: 12, right: 12, gap: 6 },
  pin: { position: "absolute", left: "50%", bottom: "50%", width: 32, marginLeft: -16, alignItems: "center" },
  pinHead: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.tealDark, alignItems: "center", justifyContent: "center" },
  pinHole: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.white },
  pinStem: { width: 4, height: 12, marginTop: -1, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: colors.tealDark },
  locate: { position: "absolute", right: 12, bottom: 16, width: 46, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
});
