import * as Location from "expo-location";

import type { GeoPoint } from "@/lib/validation";

/** `denied` can be asked again; `blocked` must be changed in the device settings. */
export type DeviceLocationFailure = "disabled" | "denied" | "blocked" | "failed";
export type DeviceLocationResult = { point: GeoPoint } | { failure: DeviceLocationFailure };

const TIMEOUT_MS = 30_000;

/** `true` bila dialog izin sistem akan muncul, sehingga penjelasan perlu ditampilkan lebih dulu. */
export async function needsLocationExplanation() {
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    return !permission.granted && permission.canAskAgain;
  } catch {
    return false;
  }
}

/** Asks for permission when needed, then reads the current position. Never throws. */
export async function getDeviceLocation(): Promise<DeviceLocationResult> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    if (!(await Location.hasServicesEnabledAsync())) return { failure: "disabled" };
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return { failure: permission.canAskAgain ? "denied" : "blocked" };
    const options = {
      // High, bukan Balanced (±100 m): titik ini menjadi lokasi usaha di peta, jadi harus jatuh di bangunannya.
      accuracy: Location.Accuracy.High,
      timeInterval: 0,
      // Expo forwards this option to the browser's Geolocation API.
      maximumAge: 0,
    };
    const { coords } = await Promise.race([
      Location.getCurrentPositionAsync(options),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Location request timed out")), TIMEOUT_MS);
      }),
    ]);
    return { point: { lat: coords.latitude, lng: coords.longitude } };
  } catch {
    return { failure: "failed" };
  } finally {
    clearTimeout(timeout);
  }
}
