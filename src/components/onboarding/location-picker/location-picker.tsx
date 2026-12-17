import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, Button, Icon, LoadingView, Notice } from "@/components/ui";
import { getDeviceLocation, type DeviceLocationFailure, type DeviceLocationResult } from "@/lib/device-location";
import { formatBusinessLocation, type GeoPoint } from "@/lib/validation";
import { colors, radius } from "@/theme";

import type { MapCamera, MapEvent, MapFrameHandle } from "./map-document";
import { MapFrame } from "./map-frame";

/** Monas, Jakarta: only a starting view, it can't be confirmed without moving the map. */
const DEFAULT_CAMERA: MapCamera = { lat: -6.175392, lng: 106.827153, zoom: 12 };
const PLACE_ZOOM = 17;
const MIN_CONFIRM_ZOOM = 15;
const LOAD_TIMEOUT_MS = 20_000;

const FAILURE: Record<DeviceLocationFailure, { title: string; text: string }> = {
  disabled: { title: "Layanan lokasi belum aktif", text: "Geser peta ke tempat usahamu, atau aktifkan lokasi di pengaturan perangkat." },
  denied: { title: "Izin lokasi belum aktif", text: "Geser peta ke tempat usahamu, atau ketuk tombol lokasi untuk memberi izin." },
  blocked: { title: "Izin lokasi belum aktif", text: "Geser peta ke tempat usahamu, atau aktifkan izin di pengaturan perangkat." },
  failed: { title: "Lokasi saat ini gagal didapat", text: "Geser peta ke tempat usahamu, atau ketuk tombol lokasi untuk coba lagi." },
};

type Props = {
  /** Point already filled in the form. Without it the map opens at the device location. */
  value?: GeoPoint;
  onConfirm: (point: GeoPoint) => void;
  onClose: () => void;
};

const isDefault = ({ lat, lng }: GeoPoint) =>
  Math.abs(lat - DEFAULT_CAMERA.lat) < 1e-4 && Math.abs(lng - DEFAULT_CAMERA.lng) < 1e-4;

/** Full-screen map with a fixed centre pin. Mount it to open, unmount it to close. */
export function LocationPicker({ value, onConfirm, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const map = useRef<MapFrameHandle>(null);
  const mounted = useRef(true);
  const [camera, setCamera] = useState<MapCamera>(value ? { ...value, zoom: PLACE_ZOOM } : DEFAULT_CAMERA);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [devicePoint, setDevicePoint] = useState<GeoPoint>();
  const [locating, setLocating] = useState(!value);
  const [failure, setFailure] = useState<DeviceLocationFailure>();

  const applyLocation = useCallback((result: DeviceLocationResult) => {
    if (!mounted.current) return;
    setLocating(false);
    if ("failure" in result) setFailure(result.failure);
    else setDevicePoint(result.point);
  }, []);

  const hasValue = !!value;
  useEffect(() => {
    mounted.current = true;
    if (!hasValue) void getDeviceLocation().then(applyLocation);
    return () => { mounted.current = false; };
  }, [hasValue, applyLocation]);

  // The position may arrive before the map has loaded, so wait for both.
  useEffect(() => {
    if (status === "ready" && devicePoint) map.current?.focus(devicePoint);
  }, [status, devicePoint]);

  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setStatus("error"), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [status, attempt]);

  const onEvent = useCallback((event: MapEvent) => {
    if (event.type === "move") setCamera({ lat: event.lat, lng: event.lng, zoom: event.zoom });
    else setStatus(event.type);
  }, []);

  const blocker = !value && isDefault(camera) ? "Geser peta dulu" : camera.zoom < MIN_CONFIRM_ZOOM ? "Perbesar peta dulu" : undefined;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]} accessibilityViewIsModal>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Kembali ke alamat" hitSlop={6}>
            <Icon name="back" size={22} />
          </Pressable>
          <AppText variant="title" accessibilityRole="header" style={{ flex: 1, textAlign: "center" }}>Pilih titik lokasi</AppText>
          <View style={styles.iconBtn} />
        </View>

        {status === "error" ? (
          <>
            <View style={styles.error}>
              <Icon name="map" size={40} color={colors.muted} />
              <AppText variant="title" center>Peta gagal dimuat</AppText>
              <AppText center color={colors.muted}>Cek koneksi internet kamu, lalu coba lagi. Titik lokasi juga bisa diisi tanpa peta.</AppText>
            </View>
            <View style={styles.panel}>
              <Button title="Coba lagi" onPress={() => { setAttempt((n) => n + 1); setStatus("loading"); }} />
              <Button title="Isi tanpa peta" variant="outline" onPress={onClose} />
            </View>
          </>
        ) : (
          <>
            <View style={styles.map}>
              <MapFrame key={attempt} ref={map} initial={camera} onEvent={onEvent} />
              {status === "loading" ? (
                <View style={styles.loading}><LoadingView label="Memuat peta…" /></View>
              ) : (
                <>
                  <View style={styles.pin} pointerEvents="none">
                    <View style={styles.pinHead}><View style={styles.pinHole} /></View>
                    <View style={styles.pinStem} />
                  </View>
                  <Pressable
                    onPress={() => { setLocating(true); setFailure(undefined); setDevicePoint(undefined); void getDeviceLocation().then(applyLocation); }}
                    disabled={locating}
                    style={styles.locate}
                    accessibilityRole="button"
                    accessibilityLabel="Ke lokasi saya"
                    accessibilityState={{ busy: locating }}
                  >
                    {locating ? <ActivityIndicator color={colors.tealDark} /> : <Icon name="aim" color={colors.tealDark} />}
                  </Pressable>
                </>
              )}
              {failure ? (
                <Notice tone="warn" title={FAILURE[failure].title} style={styles.notice}>{FAILURE[failure].text}</Notice>
              ) : null}
            </View>
            <View style={styles.panel}>
              <AppText weight="semibold">Geser peta sampai ujung pin tepat di tempat usahamu.</AppText>
              <View style={styles.coords}>
                <Icon name="pin" size={18} color={colors.tealDeep} />
                <AppText weight="semibold" color={colors.tealDeep}>{formatBusinessLocation(camera)}</AppText>
              </View>
              <Button
                title={status === "ready" && blocker ? blocker : "Pakai titik ini"}
                disabled={status !== "ready" || !!blocker}
                onPress={() => onConfirm({ lat: camera.lat, lng: camera.lng })}
                testID="btn-confirm-location"
              />
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  header: { height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 6 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  map: { flex: 1, overflow: "hidden", backgroundColor: colors.surface },
  loading: { ...StyleSheet.absoluteFill, backgroundColor: colors.surface },
  error: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40, backgroundColor: colors.surface },
  panel: { padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  coords: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.sm, backgroundColor: colors.tealSoft },
  notice: { position: "absolute", top: 12, left: 12, right: 12 },
  // The stem's bottom edge sits exactly on the map centre.
  pin: { position: "absolute", left: "50%", bottom: "50%", width: 36, marginLeft: -18, alignItems: "center" },
  pinHead: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.orange, alignItems: "center", justifyContent: "center" },
  pinHole: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.white },
  pinStem: { width: 4, height: 16, marginTop: -1, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: colors.orange },
  locate: { position: "absolute", right: 12, bottom: 16, width: 46, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
});
