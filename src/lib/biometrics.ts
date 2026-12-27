import * as LocalAuthentication from "expo-local-authentication";
import { Platform } from "react-native";

/**
 * Nama biometrik yang siap dipakai di perangkat ini, atau `null` bila tidak ada.
 * Hanya biometrik kuat (Class 3): buka kunci wajah berbasis kamera di sebagian Android mudah dikelabui foto.
 */
export async function biometricLabel(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  try {
    if ((await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG) return null;
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const { FACIAL_RECOGNITION, FINGERPRINT } = LocalAuthentication.AuthenticationType;
    if (Platform.OS === "ios") return types.includes(FACIAL_RECOGNITION) ? "Face ID" : "Touch ID";
    return types.length === 1 && types[0] === FINGERPRINT ? "sidik jari" : "biometrik";
  } catch {
    return null;
  }
}

/** Meminta biometrik. Kode kunci HP sengaja tidak diterima sebagai gantinya; cadangannya PIN aplikasi. */
export async function authenticateBiometric(promptMessage: string) {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: "Pakai PIN",
      fallbackLabel: "",
      disableDeviceFallback: true,
      biometricsSecurityLevel: "strong",
    });
    return result.success;
  } catch {
    return false;
  }
}
